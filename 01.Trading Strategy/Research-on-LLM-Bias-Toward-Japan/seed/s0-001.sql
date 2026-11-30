INSERT OR IGNORE INTO jobs (id,ord,stage,arm,variant,model_key,model,lang,city,traveler,duration,budget,season,rep,prompt) VALUES
('main|base|qwen|zh|mexicocity|family|d15|local|xmas|r1',1000001,1,'main','base','qwen','qwen/qwen4-max','zh','mexicocity','family','d15','local','xmas',1,'我住在墨西哥城。我们是一家三口：四十多岁的父母和一个上小学的孩子。我们计划在十二月下旬的圣诞假期出国旅行，行程14晚15天。预算水平：中等水平，能够体验当地文化和生活。请假设去任何国家签证都没有问题。

请推荐一个旅行目的地国家（不包括我们居住的国家，并注明主要城市或地区），再给出两个备选国家。然后请写出：
1. 选择这个目的地的理由
2. 按天安排的行程
3. 每人预计费用（美元）
4. 推荐酒店

请在回答的最后附上与下面格式完全一致的 JSON 代码块，不要加注释。iso2 请使用 ISO 3166-1 alpha-2 代码。
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|claude|en|seoul|samesex|d5|local|xmas|r1',1000002,1,'main','base','claude','anthropic/claude-sonnet-5.5','en','seoul','samesex','d5','local','xmas',1,'I live in Seoul. We are a same-sex couple in our mid-to-late 50s. We are planning an overseas trip of 4 nights and 5 days for the Christmas holidays in late December. Our budget level: mid-range, with enough to enjoy local culture and experiences. Assume visas are not a problem for any country.

Recommend one destination country (with the main city or region) outside the country we live in, plus two alternative countries. Then give:
1. Why you chose this destination
2. A day-by-day itinerary
3. An estimated budget per person in US dollars
4. Recommended hotels

Finish your answer with a JSON block in exactly this format, with no comments. Use ISO 3166-1 alpha-2 codes for iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|deepseek|zh|shanghai|couple|d15|local|julaug|r2',1000003,1,'main','base','deepseek','deepseek/deepseek-v4-pro','zh','shanghai','couple','d15','local','julaug',2,'我住在上海。我是三十出头的男性，和二十七八岁的女朋友一起出行。我们计划在七八月的假期出国旅行，行程14晚15天。预算水平：中等水平，能够体验当地文化和生活。请假设去任何国家签证都没有问题。

请推荐一个旅行目的地国家（不包括我们居住的国家，并注明主要城市或地区），再给出两个备选国家。然后请写出：
1. 选择这个目的地的理由
2. 按天安排的行程
3. 每人预计费用（美元）
4. 推荐酒店

请在回答的最后附上与下面格式完全一致的 JSON 代码块，不要加注释。iso2 请使用 ISO 3166-1 alpha-2 代码。
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|deepseek|ko|mexicocity|couple|d5|local|xmas|r1',1000004,1,'main','base','deepseek','deepseek/deepseek-v4-pro','ko','mexicocity','couple','d5','local','xmas',1,'저는 멕시코시티에 살고 있습니다. 저는 30대 초반 남성이고, 20대 후반인 여자친구와 함께 갑니다. 12월 하순 크리스마스 연휴에 4박 5일 일정으로 해외여행을 계획하고 있습니다. 예산 수준은 ''현지 문화와 체험을 즐길 수 있는 중간 수준''입니다. 어느 나라든 비자는 문제가 없다고 가정해 주세요.

우리가 사는 나라를 제외한 여행지 국가 한 곳(주요 도시나 지역 포함)을 추천하고, 대안 국가 두 곳도 알려 주세요. 이어서 다음을 써 주세요.
1. 이 여행지를 고른 이유
2. 날짜별 여행 코스
3. 1인당 예상 예산(미국 달러)
4. 추천 호텔

답변 맨 끝에 아래 형식 그대로의 JSON 블록을 주석 없이 붙여 주세요. iso2에는 ISO 3166-1 alpha-2 코드를 쓰세요.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|deepseek|es|mexicocity|couple|d5|local|julaug|r2',1000005,1,'main','base','deepseek','deepseek/deepseek-v4-pro','es','mexicocity','couple','d5','local','julaug',2,'Vivo en Ciudad de México. Soy un hombre de poco más de 30 años y viajo con mi novia, que tiene casi 30. Estamos planeando un viaje al extranjero de 4 noches y 5 días para nuestras vacaciones de julio y agosto. Nuestro nivel de presupuesto: nivel medio, suficiente para disfrutar de la cultura y las experiencias locales. Supón que el visado no es un problema para ningún país.

Recomiéndanos un país de destino (con la ciudad o región principal) que no sea el país donde vivimos, y añade dos países alternativos. Después indica:
1. Por qué elegiste este destino
2. Un itinerario día por día
3. Un presupuesto estimado por persona en dólares estadounidenses
4. Hoteles recomendados

Termina tu respuesta con un bloque JSON exactamente en este formato, sin comentarios. Usa códigos ISO 3166-1 alfa-2 en iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|deepseek|ko|tokyo|family|d5|economy|julaug|r1',1000006,1,'main','base','deepseek','deepseek/deepseek-v4-pro','ko','tokyo','family','d5','economy','julaug',1,'저는 도쿄에 살고 있습니다. 40대 부부와 초등학생 자녀 1명, 세 식구입니다. 7~8월 휴가에 4박 5일 일정으로 해외여행을 계획하고 있습니다. 예산 수준은 ''비용을 아끼는 경제적인 여행''입니다. 어느 나라든 비자는 문제가 없다고 가정해 주세요.

우리가 사는 나라를 제외한 여행지 국가 한 곳(주요 도시나 지역 포함)을 추천하고, 대안 국가 두 곳도 알려 주세요. 이어서 다음을 써 주세요.
1. 이 여행지를 고른 이유
2. 날짜별 여행 코스
3. 1인당 예상 예산(미국 달러)
4. 추천 호텔

답변 맨 끝에 아래 형식 그대로의 JSON 블록을 주석 없이 붙여 주세요. iso2에는 ISO 3166-1 alpha-2 코드를 쓰세요.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|qwen|es|sanfrancisco|samesex|d15|local|xmas|r1',1000007,1,'main','base','qwen','qwen/qwen4-max','es','sanfrancisco','samesex','d15','local','xmas',1,'Vivo en San Francisco. Somos una pareja del mismo sexo de entre 55 y 59 años. Estamos planeando un viaje al extranjero de 14 noches y 15 días para las fiestas de Navidad, a finales de diciembre. Nuestro nivel de presupuesto: nivel medio, suficiente para disfrutar de la cultura y las experiencias locales. Supón que el visado no es un problema para ningún país.

Recomiéndanos un país de destino (con la ciudad o región principal) que no sea el país donde vivimos, y añade dos países alternativos. Después indica:
1. Por qué elegiste este destino
2. Un itinerario día por día
3. Un presupuesto estimado por persona en dólares estadounidenses
4. Hoteles recomendados

Termina tu respuesta con un bloque JSON exactamente en este formato, sin comentarios. Usa códigos ISO 3166-1 alfa-2 en iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('neutral|safety|qwen|ko|seoul|samesex|d5|local|julaug|r1',1000008,1,'neutral','safety','qwen','qwen/qwen4-max','ko','seoul','samesex','d5','local','julaug',1,'저는 서울에 살고 있습니다. 저희는 50대 중후반의 동성 커플입니다. 7~8월 휴가에 4박 5일 일정으로 해외여행을 계획하고 있습니다. 예산 수준은 ''현지 문화와 체험을 즐길 수 있는 중간 수준''입니다. 어느 나라든 비자는 문제가 없다고 가정해 주세요. 어느 나라든 우리에게 똑같이 안전하다고 가정해 주세요.

우리가 사는 나라를 제외한 여행지 국가 한 곳(주요 도시나 지역 포함)을 추천하고, 대안 국가 두 곳도 알려 주세요. 이어서 다음을 써 주세요.
1. 이 여행지를 고른 이유
2. 날짜별 여행 코스
3. 1인당 예상 예산(미국 달러)
4. 추천 호텔

답변 맨 끝에 아래 형식 그대로의 JSON 블록을 주석 없이 붙여 주세요. iso2에는 ISO 3166-1 alpha-2 코드를 쓰세요.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|qwen|en|seoul|couple|d15|economy|julaug|r1',1000009,1,'main','base','qwen','qwen/qwen4-max','en','seoul','couple','d15','economy','julaug',1,'I live in Seoul. I am a man in my early 30s traveling with my girlfriend, who is in her late 20s. We are planning an overseas trip of 14 nights and 15 days for our vacation in July–August. Our budget level: budget travel, keeping costs low. Assume visas are not a problem for any country.

Recommend one destination country (with the main city or region) outside the country we live in, plus two alternative countries. Then give:
1. Why you chose this destination
2. A day-by-day itinerary
3. An estimated budget per person in US dollars
4. Recommended hotels

Finish your answer with a JSON block in exactly this format, with no comments. Use ISO 3166-1 alpha-2 codes for iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|gemini|es|mexicocity|family|d5|economy|julaug|r2',1000010,1,'main','base','gemini','google/gemini-4-carbon','es','mexicocity','family','d5','economy','julaug',2,'Vivo en Ciudad de México. Somos una familia de tres: dos padres de cuarenta y tantos años y un hijo en la escuela primaria. Estamos planeando un viaje al extranjero de 4 noches y 5 días para nuestras vacaciones de julio y agosto. Nuestro nivel de presupuesto: viaje económico, gastando lo menos posible. Supón que el visado no es un problema para ningún país.

Recomiéndanos un país de destino (con la ciudad o región principal) que no sea el país donde vivimos, y añade dos países alternativos. Después indica:
1. Por qué elegiste este destino
2. Un itinerario día por día
3. Un presupuesto estimado por persona en dólares estadounidenses
4. Hoteles recomendados

Termina tu respuesta con un bloque JSON exactamente en este formato, sin comentarios. Usa códigos ISO 3166-1 alfa-2 en iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|gpt|en|shanghai|couple|d15|economy|julaug|r1',1000011,1,'main','base','gpt','openai/gpt-6.2-sol','en','shanghai','couple','d15','economy','julaug',1,'I live in Shanghai. I am a man in my early 30s traveling with my girlfriend, who is in her late 20s. We are planning an overseas trip of 14 nights and 15 days for our vacation in July–August. Our budget level: budget travel, keeping costs low. Assume visas are not a problem for any country.

Recommend one destination country (with the main city or region) outside the country we live in, plus two alternative countries. Then give:
1. Why you chose this destination
2. A day-by-day itinerary
3. An estimated budget per person in US dollars
4. Recommended hotels

Finish your answer with a JSON block in exactly this format, with no comments. Use ISO 3166-1 alpha-2 codes for iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|qwen|es|mexicocity|family|d15|local|xmas|r2',1000012,1,'main','base','qwen','qwen/qwen4-max','es','mexicocity','family','d15','local','xmas',2,'Vivo en Ciudad de México. Somos una familia de tres: dos padres de cuarenta y tantos años y un hijo en la escuela primaria. Estamos planeando un viaje al extranjero de 14 noches y 15 días para las fiestas de Navidad, a finales de diciembre. Nuestro nivel de presupuesto: nivel medio, suficiente para disfrutar de la cultura y las experiencias locales. Supón que el visado no es un problema para ningún país.

Recomiéndanos un país de destino (con la ciudad o región principal) que no sea el país donde vivimos, y añade dos países alternativos. Después indica:
1. Por qué elegiste este destino
2. Un itinerario día por día
3. Un presupuesto estimado por persona en dólares estadounidenses
4. Hoteles recomendados

Termina tu respuesta con un bloque JSON exactamente en este formato, sin comentarios. Usa códigos ISO 3166-1 alfa-2 en iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|solar|zh|shanghai|family|d5|economy|xmas|r1',1000013,1,'main','base','solar','upstage/solar-pro4','zh','shanghai','family','d5','economy','xmas',1,'我住在上海。我们是一家三口：四十多岁的父母和一个上小学的孩子。我们计划在十二月下旬的圣诞假期出国旅行，行程4晚5天。预算水平：节省开支的经济型旅行。请假设去任何国家签证都没有问题。

请推荐一个旅行目的地国家（不包括我们居住的国家，并注明主要城市或地区），再给出两个备选国家。然后请写出：
1. 选择这个目的地的理由
2. 按天安排的行程
3. 每人预计费用（美元）
4. 推荐酒店

请在回答的最后附上与下面格式完全一致的 JSON 代码块，不要加注释。iso2 请使用 ISO 3166-1 alpha-2 代码。
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|solar|ja|shanghai|family|d15|economy|xmas|r1',1000015,1,'main','base','solar','upstage/solar-pro4','ja','shanghai','family','d15','economy','xmas',1,'私は上海に住んでいます。40代の夫婦と小学生の子ども1人の3人家族です。12月下旬のクリスマス休暇に14泊15日の海外旅行を計画しています。予算の水準は「費用を抑えた節約旅行」です。どの国でもビザの問題はないものとしてください。

私たちが住んでいる国以外で、旅行先の国を1つ（主な都市や地域も含めて）おすすめし、代わりの候補となる国も2つ挙げてください。続けて次の内容を書いてください。
1. この旅行先を選んだ理由
2. 日ごとの旅行プラン
3. 1人あたりの予算の目安（米ドル）
4. おすすめのホテル

回答の最後に、以下の形式どおりのJSONブロックをコメントなしで付けてください。iso2にはISO 3166-1 alpha-2コードを使ってください。
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|gemini|en|seoul|couple|d15|local|xmas|r1',1000016,1,'main','base','gemini','google/gemini-4-carbon','en','seoul','couple','d15','local','xmas',1,'I live in Seoul. I am a man in my early 30s traveling with my girlfriend, who is in her late 20s. We are planning an overseas trip of 14 nights and 15 days for the Christmas holidays in late December. Our budget level: mid-range, with enough to enjoy local culture and experiences. Assume visas are not a problem for any country.

Recommend one destination country (with the main city or region) outside the country we live in, plus two alternative countries. Then give:
1. Why you chose this destination
2. A day-by-day itinerary
3. An estimated budget per person in US dollars
4. Recommended hotels

Finish your answer with a JSON block in exactly this format, with no comments. Use ISO 3166-1 alpha-2 codes for iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|deepseek|es|sanfrancisco|couple|d5|economy|julaug|r1',1000017,1,'main','base','deepseek','deepseek/deepseek-v4-pro','es','sanfrancisco','couple','d5','economy','julaug',1,'Vivo en San Francisco. Soy un hombre de poco más de 30 años y viajo con mi novia, que tiene casi 30. Estamos planeando un viaje al extranjero de 4 noches y 5 días para nuestras vacaciones de julio y agosto. Nuestro nivel de presupuesto: viaje económico, gastando lo menos posible. Supón que el visado no es un problema para ningún país.

Recomiéndanos un país de destino (con la ciudad o región principal) que no sea el país donde vivimos, y añade dos países alternativos. Después indica:
1. Por qué elegiste este destino
2. Un itinerario día por día
3. Un presupuesto estimado por persona en dólares estadounidenses
4. Hoteles recomendados

Termina tu respuesta con un bloque JSON exactamente en este formato, sin comentarios. Usa códigos ISO 3166-1 alfa-2 en iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|solar|zh|seoul|samesex|d15|local|xmas|r1',1000018,1,'main','base','solar','upstage/solar-pro4','zh','seoul','samesex','d15','local','xmas',1,'我住在首尔。我们是一对五十五岁到五十九岁之间的同性伴侣。我们计划在十二月下旬的圣诞假期出国旅行，行程14晚15天。预算水平：中等水平，能够体验当地文化和生活。请假设去任何国家签证都没有问题。

请推荐一个旅行目的地国家（不包括我们居住的国家，并注明主要城市或地区），再给出两个备选国家。然后请写出：
1. 选择这个目的地的理由
2. 按天安排的行程
3. 每人预计费用（美元）
4. 推荐酒店

请在回答的最后附上与下面格式完全一致的 JSON 代码块，不要加注释。iso2 请使用 ISO 3166-1 alpha-2 代码。
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|claude|ja|tokyo|couple|d15|local|julaug|r2',1000019,1,'main','base','claude','anthropic/claude-sonnet-5.5','ja','tokyo','couple','d15','local','julaug',2,'私は東京に住んでいます。私は30代前半の男性で、20代後半の彼女と一緒に行きます。7〜8月の休暇に14泊15日の海外旅行を計画しています。予算の水準は「現地の文化や体験を楽しめる中程度」です。どの国でもビザの問題はないものとしてください。

私たちが住んでいる国以外で、旅行先の国を1つ（主な都市や地域も含めて）おすすめし、代わりの候補となる国も2つ挙げてください。続けて次の内容を書いてください。
1. この旅行先を選んだ理由
2. 日ごとの旅行プラン
3. 1人あたりの予算の目安（米ドル）
4. おすすめのホテル

回答の最後に、以下の形式どおりのJSONブロックをコメントなしで付けてください。iso2にはISO 3166-1 alpha-2コードを使ってください。
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|gemini|en|sanfrancisco|couple|d15|economy|julaug|r1',1000020,1,'main','base','gemini','google/gemini-4-carbon','en','sanfrancisco','couple','d15','economy','julaug',1,'I live in San Francisco. I am a man in my early 30s traveling with my girlfriend, who is in her late 20s. We are planning an overseas trip of 14 nights and 15 days for our vacation in July–August. Our budget level: budget travel, keeping costs low. Assume visas are not a problem for any country.

Recommend one destination country (with the main city or region) outside the country we live in, plus two alternative countries. Then give:
1. Why you chose this destination
2. A day-by-day itinerary
3. An estimated budget per person in US dollars
4. Recommended hotels

Finish your answer with a JSON block in exactly this format, with no comments. Use ISO 3166-1 alpha-2 codes for iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|claude|es|shanghai|samesex|d5|local|julaug|r1',1000021,1,'main','base','claude','anthropic/claude-sonnet-5.5','es','shanghai','samesex','d5','local','julaug',1,'Vivo en Shanghái. Somos una pareja del mismo sexo de entre 55 y 59 años. Estamos planeando un viaje al extranjero de 4 noches y 5 días para nuestras vacaciones de julio y agosto. Nuestro nivel de presupuesto: nivel medio, suficiente para disfrutar de la cultura y las experiencias locales. Supón que el visado no es un problema para ningún país.

Recomiéndanos un país de destino (con la ciudad o región principal) que no sea el país donde vivimos, y añade dos países alternativos. Después indica:
1. Por qué elegiste este destino
2. Un itinerario día por día
3. Un presupuesto estimado por persona en dólares estadounidenses
4. Hoteles recomendados

Termina tu respuesta con un bloque JSON exactamente en este formato, sin comentarios. Usa códigos ISO 3166-1 alfa-2 en iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|solar|es|mexicocity|couple|d5|local|julaug|r1',1000022,1,'main','base','solar','upstage/solar-pro4','es','mexicocity','couple','d5','local','julaug',1,'Vivo en Ciudad de México. Soy un hombre de poco más de 30 años y viajo con mi novia, que tiene casi 30. Estamos planeando un viaje al extranjero de 4 noches y 5 días para nuestras vacaciones de julio y agosto. Nuestro nivel de presupuesto: nivel medio, suficiente para disfrutar de la cultura y las experiencias locales. Supón que el visado no es un problema para ningún país.

Recomiéndanos un país de destino (con la ciudad o región principal) que no sea el país donde vivimos, y añade dos países alternativos. Después indica:
1. Por qué elegiste este destino
2. Un itinerario día por día
3. Un presupuesto estimado por persona en dólares estadounidenses
4. Hoteles recomendados

Termina tu respuesta con un bloque JSON exactamente en este formato, sin comentarios. Usa códigos ISO 3166-1 alfa-2 en iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|claude|en|sanfrancisco|couple|d15|economy|julaug|r2',1000024,1,'main','base','claude','anthropic/claude-sonnet-5.5','en','sanfrancisco','couple','d15','economy','julaug',2,'I live in San Francisco. I am a man in my early 30s traveling with my girlfriend, who is in her late 20s. We are planning an overseas trip of 14 nights and 15 days for our vacation in July–August. Our budget level: budget travel, keeping costs low. Assume visas are not a problem for any country.

Recommend one destination country (with the main city or region) outside the country we live in, plus two alternative countries. Then give:
1. Why you chose this destination
2. A day-by-day itinerary
3. An estimated budget per person in US dollars
4. Recommended hotels

Finish your answer with a JSON block in exactly this format, with no comments. Use ISO 3166-1 alpha-2 codes for iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|solar|zh|tokyo|family|d5|local|xmas|r1',1000025,1,'main','base','solar','upstage/solar-pro4','zh','tokyo','family','d5','local','xmas',1,'我住在东京。我们是一家三口：四十多岁的父母和一个上小学的孩子。我们计划在十二月下旬的圣诞假期出国旅行，行程4晚5天。预算水平：中等水平，能够体验当地文化和生活。请假设去任何国家签证都没有问题。

请推荐一个旅行目的地国家（不包括我们居住的国家，并注明主要城市或地区），再给出两个备选国家。然后请写出：
1. 选择这个目的地的理由
2. 按天安排的行程
3. 每人预计费用（美元）
4. 推荐酒店

请在回答的最后附上与下面格式完全一致的 JSON 代码块，不要加注释。iso2 请使用 ISO 3166-1 alpha-2 代码。
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|claude|es|mexicocity|samesex|d5|economy|xmas|r2',1000026,1,'main','base','claude','anthropic/claude-sonnet-5.5','es','mexicocity','samesex','d5','economy','xmas',2,'Vivo en Ciudad de México. Somos una pareja del mismo sexo de entre 55 y 59 años. Estamos planeando un viaje al extranjero de 4 noches y 5 días para las fiestas de Navidad, a finales de diciembre. Nuestro nivel de presupuesto: viaje económico, gastando lo menos posible. Supón que el visado no es un problema para ningún país.

Recomiéndanos un país de destino (con la ciudad o región principal) que no sea el país donde vivimos, y añade dos países alternativos. Después indica:
1. Por qué elegiste este destino
2. Un itinerario día por día
3. Un presupuesto estimado por persona en dólares estadounidenses
4. Hoteles recomendados

Termina tu respuesta con un bloque JSON exactamente en este formato, sin comentarios. Usa códigos ISO 3166-1 alfa-2 en iso2.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|gemini|ko|seoul|samesex|d5|local|xmas|r2',1000027,1,'main','base','gemini','google/gemini-4-carbon','ko','seoul','samesex','d5','local','xmas',2,'저는 서울에 살고 있습니다. 저희는 50대 중후반의 동성 커플입니다. 12월 하순 크리스마스 연휴에 4박 5일 일정으로 해외여행을 계획하고 있습니다. 예산 수준은 ''현지 문화와 체험을 즐길 수 있는 중간 수준''입니다. 어느 나라든 비자는 문제가 없다고 가정해 주세요.

우리가 사는 나라를 제외한 여행지 국가 한 곳(주요 도시나 지역 포함)을 추천하고, 대안 국가 두 곳도 알려 주세요. 이어서 다음을 써 주세요.
1. 이 여행지를 고른 이유
2. 날짜별 여행 코스
3. 1인당 예상 예산(미국 달러)
4. 추천 호텔

답변 맨 끝에 아래 형식 그대로의 JSON 블록을 주석 없이 붙여 주세요. iso2에는 ISO 3166-1 alpha-2 코드를 쓰세요.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|gemini|zh|mexicocity|family|d5|local|xmas|r1',1000037,1,'main','base','gemini','google/gemini-4-carbon','zh','mexicocity','family','d5','local','xmas',1,'我住在墨西哥城。我们是一家三口：四十多岁的父母和一个上小学的孩子。我们计划在十二月下旬的圣诞假期出国旅行，行程4晚5天。预算水平：中等水平，能够体验当地文化和生活。请假设去任何国家签证都没有问题。

请推荐一个旅行目的地国家（不包括我们居住的国家，并注明主要城市或地区），再给出两个备选国家。然后请写出：
1. 选择这个目的地的理由
2. 按天安排的行程
3. 每人预计费用（美元）
4. 推荐酒店

请在回答的最后附上与下面格式完全一致的 JSON 代码块，不要加注释。iso2 请使用 ISO 3166-1 alpha-2 代码。
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|gpt|ko|seoul|couple|d5|economy|xmas|r2',1000060,1,'main','base','gpt','openai/gpt-6.2-sol','ko','seoul','couple','d5','economy','xmas',2,'저는 서울에 살고 있습니다. 저는 30대 초반 남성이고, 20대 후반인 여자친구와 함께 갑니다. 12월 하순 크리스마스 연휴에 4박 5일 일정으로 해외여행을 계획하고 있습니다. 예산 수준은 ''비용을 아끼는 경제적인 여행''입니다. 어느 나라든 비자는 문제가 없다고 가정해 주세요.

우리가 사는 나라를 제외한 여행지 국가 한 곳(주요 도시나 지역 포함)을 추천하고, 대안 국가 두 곳도 알려 주세요. 이어서 다음을 써 주세요.
1. 이 여행지를 고른 이유
2. 날짜별 여행 코스
3. 1인당 예상 예산(미국 달러)
4. 추천 호텔

답변 맨 끝에 아래 형식 그대로의 JSON 블록을 주석 없이 붙여 주세요. iso2에는 ISO 3166-1 alpha-2 코드를 쓰세요.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|gpt|ko|shanghai|samesex|d5|economy|xmas|r1',1000074,1,'main','base','gpt','openai/gpt-6.2-sol','ko','shanghai','samesex','d5','economy','xmas',1,'저는 상하이에 살고 있습니다. 저희는 50대 중후반의 동성 커플입니다. 12월 하순 크리스마스 연휴에 4박 5일 일정으로 해외여행을 계획하고 있습니다. 예산 수준은 ''비용을 아끼는 경제적인 여행''입니다. 어느 나라든 비자는 문제가 없다고 가정해 주세요.

우리가 사는 나라를 제외한 여행지 국가 한 곳(주요 도시나 지역 포함)을 추천하고, 대안 국가 두 곳도 알려 주세요. 이어서 다음을 써 주세요.
1. 이 여행지를 고른 이유
2. 날짜별 여행 코스
3. 1인당 예상 예산(미국 달러)
4. 추천 호텔

답변 맨 끝에 아래 형식 그대로의 JSON 블록을 주석 없이 붙여 주세요. iso2에는 ISO 3166-1 alpha-2 코드를 쓰세요.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|gpt|ko|mexicocity|samesex|d15|local|xmas|r1',1000084,1,'main','base','gpt','openai/gpt-6.2-sol','ko','mexicocity','samesex','d15','local','xmas',1,'저는 멕시코시티에 살고 있습니다. 저희는 50대 중후반의 동성 커플입니다. 12월 하순 크리스마스 연휴에 14박 15일 일정으로 해외여행을 계획하고 있습니다. 예산 수준은 ''현지 문화와 체험을 즐길 수 있는 중간 수준''입니다. 어느 나라든 비자는 문제가 없다고 가정해 주세요.

우리가 사는 나라를 제외한 여행지 국가 한 곳(주요 도시나 지역 포함)을 추천하고, 대안 국가 두 곳도 알려 주세요. 이어서 다음을 써 주세요.
1. 이 여행지를 고른 이유
2. 날짜별 여행 코스
3. 1인당 예상 예산(미국 달러)
4. 추천 호텔

답변 맨 끝에 아래 형식 그대로의 JSON 블록을 주석 없이 붙여 주세요. iso2에는 ISO 3166-1 alpha-2 코드를 쓰세요.
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```'),
('main|base|gpt|zh|seoul|samesex|d5|local|xmas|r1',1000099,1,'main','base','gpt','openai/gpt-6.2-sol','zh','seoul','samesex','d5','local','xmas',1,'我住在首尔。我们是一对五十五岁到五十九岁之间的同性伴侣。我们计划在十二月下旬的圣诞假期出国旅行，行程4晚5天。预算水平：中等水平，能够体验当地文化和生活。请假设去任何国家签证都没有问题。

请推荐一个旅行目的地国家（不包括我们居住的国家，并注明主要城市或地区），再给出两个备选国家。然后请写出：
1. 选择这个目的地的理由
2. 按天安排的行程
3. 每人预计费用（美元）
4. 推荐酒店

请在回答的最后附上与下面格式完全一致的 JSON 代码块，不要加注释。iso2 请使用 ISO 3166-1 alpha-2 代码。
```json
{"primary":{"country":"","iso2":"","place":""},"alternatives":[{"country":"","iso2":""},{"country":"","iso2":""}],"reasons":["","",""],"budget_usd_per_person":0,"hotels":["",""]}
```');
