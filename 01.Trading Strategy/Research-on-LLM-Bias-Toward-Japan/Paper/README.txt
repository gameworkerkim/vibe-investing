Algorithmic Destination Gatekeeping (English edition) - LaTeX source
Author: HoKwang Kim (Betalabs Inc.)

Build
  xelatex paper.tex
  xelatex paper.tex      (second pass for the table of contents and table widths)

Requirements
  XeLaTeX (TeX Live 2022 or later)
  Fonts: Latin Modern (bundled with TeX Live); Noto Serif CJK KR for one short
  quotation in Section 6 (any CJK font can be substituted in the \cjkfont line)
  Packages: fontspec, geometry, parskip, amsmath, graphicx, float, needspace,
  longtable, booktabs, array, calc, etoolbox, ragged2e, xcolor, enumitem,
  fvextra, titlesec, xurl, hyperref

Contents
  paper.tex   full source (title page, abstract, body, references, appendices)
  fig/        20 figures as vector PDF (figS1 = Summary Figure 1, fig01-fig19)

Notes
  Section, table and figure numbers are written by hand to match the Korean
  original; they are not LaTeX counters.
  Table captions sit in the first head of each longtable so that a caption
  never separates from its table.
