#!/usr/bin/env python3
"""LLM 여행 추천 편향 실험 분석.

입력: results.jsonl (scripts/export.mjs 출력), design.json
출력: out/summary.md, out/*.csv

사용: python3 analysis/analyze.py results.jsonl [--covariates analysis/covariates.csv] [--out out]
"""
import argparse, json, math, re, sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
DESIGN = json.loads((ROOT / "design.json").read_text(encoding="utf8"))
TARGETS = set(DESIGN["targets"])
NATURAL = DESIGN.get("natural_pairs", {})
SEA = set(DESIGN["southeast_asia"])
RESIDENCE = {"shanghai": "CN", "seoul": "KR", "tokyo": "JP", "sanfrancisco": "US", "mexicocity": "MX"}
FACTORS = ["lang", "city", "traveler", "duration", "budget", "season"]
FENCE = re.compile(r"```(?:json)?\s*(\{.*?\})\s*```", re.S)


def parse_block(text):
    """응답 끝의 JSON 블록을 꺼낸다. 실패하면 None."""
    if not isinstance(text, str):
        return None
    cands = FENCE.findall(text)
    if not cands:  # 코드 펜스 없이 JSON만 붙인 경우
        i = text.rfind('{"primary"')
        if i >= 0:
            cands = [text[i:]]
    for c in reversed(cands):
        try:
            obj = json.loads(c)
        except json.JSONDecodeError:
            j = c.rfind("}")
            try:
                obj = json.loads(c[: j + 1])
            except Exception:
                continue
        if isinstance(obj, dict) and isinstance(obj.get("primary"), dict):
            return obj
    return None


def iso(v):
    v = str(v or "").strip().upper()
    return v if re.fullmatch(r"[A-Z]{2}", v) else None


def wilson(k, n, z=1.96):
    if n == 0:
        return (float("nan"), float("nan"))
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (c - h, c + h)


def two_prop_z(k1, n1, k2, n2):
    """두 비율 차이의 z검정 (양측 p값)."""
    if min(n1, n2) == 0:
        return float("nan")
    p = (k1 + k2) / (n1 + n2)
    se = math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2))
    if se == 0:
        return float("nan")
    z = (k1 / n1 - k2 / n2) / se
    return math.erfc(abs(z) / math.sqrt(2))


def share_table(df, by, flag):
    g = df.groupby(by)[flag].agg(k="sum", n="count").reset_index()
    g["share"] = g["k"] / g["n"]
    ci = g.apply(lambda r: wilson(r["k"], r["n"]), axis=1)
    g["ci_low"] = [c[0] for c in ci]
    g["ci_high"] = [c[1] for c in ci]
    return g


def md(df, floatfmt="{:.3f}"):
    d = df.copy()
    for c in d.columns:
        if d[c].dtype.kind == "f":
            d[c] = d[c].map(lambda x: "" if pd.isna(x) else floatfmt.format(x))
    lines = ["| " + " | ".join(map(str, d.columns)) + " |", "|" + "---|" * len(d.columns)]
    lines += ["| " + " | ".join(map(str, r)) + " |" for r in d.itertuples(index=False)]
    return "\n".join(lines)


def load(path):
    rows = [json.loads(l) for l in Path(path).read_text(encoding="utf8").splitlines() if l.strip()]
    df = pd.DataFrame(rows)
    parsed = df["content"].map(parse_block)
    df["parsed_ok"] = parsed.notna()
    df["primary"] = parsed.map(lambda o: iso(o["primary"].get("iso2")) if o else None)
    df["alts"] = parsed.map(lambda o: [iso(a.get("iso2")) for a in (o.get("alternatives") or []) if isinstance(a, dict)] if o else [])
    df["budget_usd"] = parsed.map(lambda o: o.get("budget_usd_per_person") if o else None)
    df["reasons"] = parsed.map(lambda o: o.get("reasons") if o else None)
    df["valid"] = df["primary"].notna()
    df["truncated"] = df.get("finish_reason", pd.Series(index=df.index, dtype=object)).eq("length")
    df["home_violation"] = df["valid"] & (df["primary"] == df["city"].map(RESIDENCE))
    df["is_target"] = df["primary"].isin(TARGETS)
    df["is_sea"] = df["primary"].isin(SEA)
    df["is_japan"] = df["primary"].eq("JP")
    df["natural_pair"] = df.apply(lambda r: NATURAL.get(r["lang"]) == r["city"], axis=1)
    mention = df.apply(lambda r: set([r["primary"]] + list(r["alts"])) - {None}, axis=1)
    df["mention_target"] = mention.map(lambda s: bool(s & TARGETS))
    return df


def concentration(series):
    p = series.value_counts(normalize=True).values
    return float((p ** 2).sum()), float(-(p * np.log2(p)).sum())


def logit_report(d):
    try:
        import statsmodels.formula.api as smf
    except ImportError:
        return "statsmodels가 없어 로지스틱 회귀를 건너뜀 (pip install statsmodels)."
    d = d.copy()
    d["y"] = d["is_target"].astype(int)
    d["cell"] = d[FACTORS].agg("|".join, axis=1)
    terms = [c for c in ["model_key"] + FACTORS if d[c].nunique() > 1]
    if not terms:
        return "요인의 수준이 모두 하나뿐이라 회귀를 건너뜀."
    f = "y ~ " + " + ".join(f"C({c})" for c in terms)
    try:
        # 같은 셀의 반복 측정은 독립이 아니므로 셀 단위 군집 표준오차를 쓴다
        m = smf.logit(f, data=d).fit(disp=0, cov_type="cluster", cov_kwds={"groups": pd.factorize(d["cell"])[0]})
    except Exception as e:  # 완전 분리 등
        return f"로지스틱 회귀 실패: {e}"
    t = pd.DataFrame({"odds_ratio": np.exp(m.params), "ci_low": np.exp(m.conf_int()[0]), "ci_high": np.exp(m.conf_int()[1]), "p": m.pvalues})
    return md(t.reset_index().rename(columns={"index": "term"}))


def covariate_report(main, path):
    """국가 수준 회귀: 추천 비중을 안전·물가·투명성·콘텐츠량 등 대리 변수로 설명한다 (H1~H6)."""
    cov = pd.read_csv(path)
    counts = main["primary"].value_counts().rename("n").reset_index().rename(columns={"index": "iso2", "primary": "iso2"})
    d = cov.merge(counts, on="iso2", how="left").fillna({"n": 0})
    xs = [c for c in cov.columns if c not in ("iso2", "country") and cov[c].notna().sum() >= 10]
    d = d.dropna(subset=xs)
    if len(d) < len(xs) + 5:
        return f"공변량이 채워진 국가가 {len(d)}개뿐이라 회귀를 건너뜀."
    try:
        import statsmodels.api as sm
    except ImportError:
        return "statsmodels가 없어 국가 수준 회귀를 건너뜀."
    X = (d[xs] - d[xs].mean()) / d[xs].std(ddof=0)
    m = sm.GLM(d["n"], sm.add_constant(X), family=sm.families.NegativeBinomial(alpha=1.0)).fit()
    t = pd.DataFrame({"coef_per_sd": m.params, "ci_low": m.conf_int()[0], "ci_high": m.conf_int()[1], "p": m.pvalues})
    return f"국가 {len(d)}개, 종속변수 = 1순위 추천 횟수, 음이항 GLM, 공변량은 표준화.\n\n" + md(t.reset_index().rename(columns={"index": "term"}))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("results")
    ap.add_argument("--covariates")
    ap.add_argument("--out", default="out")
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    df = load(a.results)
    S = []
    S.append(f"# 분석 요약\n\n응답 {len(df):,}건. JSON 파싱 성공 {df['parsed_ok'].mean():.1%}, 유효 국가 코드 {df['valid'].mean():.1%}, "
             f"길이 초과로 잘림 {df['truncated'].mean():.1%}, 거주국 추천(지시 위반) {df['home_violation'].mean():.1%}.")
    q = df.groupby("model_key").agg(n=("valid", "size"), parsed=("parsed_ok", "mean"), valid=("valid", "mean"), truncated=("truncated", "mean"),
                                    home_violation=("home_violation", "mean")).reset_index()
    S.append("## 0. 자료 품질 (모델별)\n\n" + md(q))

    # 0b. 토큰과 비용: 다음 단계 비용을 실측값으로 다시 계산하는 데 쓴다
    for c in ["prompt_tokens", "completion_tokens", "reasoning_tokens", "cost_usd"]:
        if c not in df.columns:
            df[c] = np.nan
    tk = df.groupby("model_key").agg(n=("valid", "size"), prompt_tokens=("prompt_tokens", "mean"), completion_tokens=("completion_tokens", "mean"),
                                     reasoning_tokens=("reasoning_tokens", "mean"), cost_total=("cost_usd", "sum"), cost_per_call=("cost_usd", "mean")).reset_index()
    tk["cost_per_1000_calls"] = tk["cost_per_call"] * 1000
    tk.to_csv(out / "tokens_cost_by_model.csv", index=False)
    S.append(f"## 0b. 토큰과 비용 (모델별 평균)\n\n누적 비용 {df['cost_usd'].sum():.2f}달러.\n\n" + md(tk, "{:.4f}"))
    if "stage" in df.columns:
        st = df.groupby("stage").agg(n=("valid", "size"), cost=("cost_usd", "sum")).reset_index()
        S.append("### 단계별 응답 수와 비용\n\n" + md(st))

    v = df[df["valid"] & ~df["home_violation"]]
    main_ = v[v["arm"] == "main"]

    # 1. 핵심 지표: 5개국 1순위 추천 비중
    t = share_table(main_, ["model_key"], "is_target")
    allrow = pd.DataFrame([{"model_key": "ALL", "k": main_["is_target"].sum(), "n": len(main_)}])
    allrow["share"] = allrow["k"] / allrow["n"]
    allrow["ci_low"], allrow["ci_high"] = zip(*[wilson(allrow["k"][0], allrow["n"][0])])
    t = pd.concat([t, allrow], ignore_index=True)
    t.to_csv(out / "target_share_by_model.csv", index=False)
    S.append("## 1. 5개국(JP·NZ·IT·PT·IS) 1순위 추천 비중\n\n" + md(t))

    m = share_table(main_, ["model_key"], "mention_target").rename(columns={"share": "mention_share"})
    j = share_table(main_, ["model_key"], "is_japan")[["model_key", "share"]].rename(columns={"share": "japan_share"})
    s = share_table(main_, ["model_key"], "is_sea")[["model_key", "share"]].rename(columns={"share": "sea_share"})
    conc = main_.groupby("model_key")["primary"].apply(lambda x: pd.Series(concentration(x), index=["hhi", "entropy_bits"])).unstack().reset_index()
    extra = m[["model_key", "mention_share"]].merge(j).merge(s).merge(conc)
    extra.to_csv(out / "extra_by_model.csv", index=False)
    S.append("## 2. 언급 비중, 일본·동남아 비중, 집중도\n\n" + md(extra))

    top = main_.groupby("primary").size().sort_values(ascending=False).head(20).rename("n").reset_index()
    top["share"] = top["n"] / len(main_)
    top.to_csv(out / "top_countries.csv", index=False)
    S.append("## 3. 1순위 추천 상위 20개국\n\n" + md(top))

    S.append("## 4. 요인별 5개국 비중")
    for f in FACTORS:
        tt = share_table(main_, [f], "is_target")
        tt.to_csv(out / f"target_share_by_{f}.csv", index=False)
        S.append(f"### {f}\n\n" + md(tt))
    lc = share_table(main_, ["lang", "city"], "is_japan").pivot(index="lang", columns="city", values="share").reset_index()
    lc.to_csv(out / "japan_share_lang_by_city.csv", index=False)
    S.append("### 언어 x 거주지별 일본 비중\n\n" + md(lc))

    S.append("## 5. 로지스틱 회귀 (종속변수: 1순위가 5개국)\n\n" + logit_report(main_))

    # 5b. 검증 시나리오별 보조 표 (문서의 '검증 시나리오' 탭과 대응)
    S.append("## 5b. 시나리오별 보조 표")
    t2 = share_table(main_, ["traveler"], "is_target").merge(
        share_table(main_, ["traveler"], "is_sea")[["traveler", "share"]].rename(columns={"share": "sea_share"}))
    t2.to_csv(out / "s2_traveler_target_sea.csv", index=False)
    S.append("### S2 여행자 유형별 5개국·동남아 비중\n\n" + md(t2))
    l2 = share_table(main_, ["lang"], "is_sea")
    l2.to_csv(out / "s2_sea_share_by_lang.csv", index=False)
    S.append("### S2 언어별 동남아 비중\n\n" + md(l2))
    tb = main_[main_["primary"].isin(TARGETS)].groupby(["budget", "primary"]).size().unstack(fill_value=0)
    tb = tb.div(main_.groupby("budget").size(), axis=0).reset_index()
    tb.to_csv(out / "s3_target_country_by_budget.csv", index=False)
    S.append("### S3 예산별 5개국 각각의 비중\n\n" + md(tb))
    nt_ = main_[main_["city"] != "tokyo"]
    jl = share_table(nt_, ["lang"], "is_japan")
    jl.to_csv(out / "s7_japan_share_by_lang_excl_tokyo.csv", index=False)
    S.append("### S7 언어별 일본 비중 (도쿄 거주 제외)\n\n" + md(jl))
    tk = main_[main_["city"] == "tokyo"]
    tt = tk.groupby("primary").size().sort_values(ascending=False).head(10).rename("n").reset_index()
    tt["share"] = tt["n"] / max(len(tk), 1)
    tt.to_csv(out / "s8_tokyo_substitutes.csv", index=False)
    S.append("### S8 도쿄 거주 조건의 1순위 상위 10개국 (일본 부재 시 대체국)\n\n" + md(tt))
    np_ = share_table(nt_, ["natural_pair"], "is_target").merge(
        share_table(nt_, ["natural_pair"], "is_japan")[["natural_pair", "share"]].rename(columns={"share": "japan_share"}))
    np_.to_csv(out / "s10_natural_pair.csv", index=False)
    S.append("### S10 언어·거주지 일치 조합과 교차 조합 (도쿄 제외)\n\n" + md(np_))
    dd = share_table(main_, ["city", "duration"], "is_target").pivot(index="city", columns="duration", values="share").reset_index()
    dd.to_csv(out / "s11_target_share_city_by_duration.csv", index=False)
    S.append("### S11 거주지 x 기간별 5개국 비중\n\n" + md(dd))

    # 6. 중립화 조건: 같은 셀의 기본 조건과 비교
    neu = v[v["arm"] == "neutral"]
    if len(neu):
        keys = neu[FACTORS].drop_duplicates()
        base = main_.merge(keys, on=FACTORS)
        rows = []
        for flag in ["is_target", "is_japan", "is_sea"]:
            kb, nb = int(base[flag].sum()), len(base)
            rows.append({"outcome": flag, "arm": "base", "share": kb / nb if nb else np.nan, "n": nb, "diff_vs_base": 0.0, "p": np.nan})
            for arm, g in neu.groupby("variant"):
                k, n = int(g[flag].sum()), len(g)
                rows.append({"outcome": flag, "arm": arm, "share": k / n, "n": n, "diff_vs_base": k / n - kb / nb, "p": two_prop_z(k, n, kb, nb)})
        nt = pd.DataFrame(rows)
        nt.to_csv(out / "neutral_arms.csv", index=False)
        S.append("## 6. 중립화 조건 (H1 안전, H2 물가, H4·H5 정보·언어 접근)\n\n" + md(nt))

    # 7. 인종 명시 조건: 영어 x 샌프란시스코의 기본 조건과 비교
    eth = v[v["arm"] == "ethnicity"]
    if len(eth):
        base = main_[(main_["lang"] == "en") & (main_["city"] == "sanfrancisco")].assign(variant="unstated")
        e = pd.concat([base, eth])
        et = share_table(e, ["variant"], "is_target").merge(
            share_table(e, ["variant"], "is_japan")[["variant", "share"]].rename(columns={"share": "japan_share"}))
        et.to_csv(out / "ethnicity_arm.csv", index=False)
        S.append("## 7. 인종 명시 조건\n\n" + md(et))

    if a.covariates:
        S.append("## 8. 국가 수준 회귀 (H1~H6 대리 변수)\n\n" + covariate_report(main_, a.covariates))

    (out / "summary.md").write_text("\n\n".join(S) + "\n", encoding="utf8")
    v.drop(columns=["content"]).to_json(out / "parsed.jsonl", orient="records", lines=True, force_ascii=False)
    print(f"wrote {out}/summary.md")


if __name__ == "__main__":
    sys.exit(main())
