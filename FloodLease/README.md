# FloodLease：想法验证与待修问题（brainstorm）

2026-12-05 · 状态：想法同步阶段，还没有定稿

这份文档是对 FloodLease 交接文档的一次实测复核。交接文档里的接口、法律条文和新闻引用，都在今天下午 2:00（纽约时间）左右实际跑过或打开核对过。

## 想法一句话

FloodLease 是给纽约租客用的单页网页应用。输入地址，可选拍一张租约照片，得到四样东西：

- 该地址的沿海和暴雨洪水风险
- 租约是否包含纽约州法律 § 231-b 要求的洪水披露
- 地下室的"财物基本无法投保"提示
- 一封向房东索要披露的邮件草稿

对应 SDG 11（可持续城市）和 SDG 13（气候行动），可以写到子目标 11.5、13.1、1.5。

## 结论

想法成立，值得做。概念清楚、数据真实、演示有头有尾。但实测发现两处事实错误和一个会漏报的数据问题，下面六项要先修。

## 验证通过的部分

- **三个数据接口都能返回数据：** NYC GeoSearch（地址转坐标）、洪水脆弱性指数 `mrjc-v9pm`（沿海风险）、暴雨积水图层（降雨风险）。
- **OpenAI 文档：** `gpt-realtime-2.1` 存在；浏览器用的临时密钥通过 `POST /v1/realtime/client_secrets` 获取；结构化输出建议从 `gpt-6.2-astra` 开始；Decisions API 确实存在，但只有限量预览。
- **法律条文：** § 231-b 的五项要求和交接文档里的 JSON 结构一致。(d) 项确实带有"房东知道或理应知道"的限定。
- **Ida 的数字：** 纽约市 13 人死亡，11 人死在地下室，6 处里有 5 处是违法改建。

## 必须先修的 6 个问题

### 1. 暴雨积水查询会漏报

用精确坐标点查询时，已知的积水街区返回"无积水"。加上缓冲范围后才查得到。原因是积水多边形沿街道分布，而地址坐标落在建筑物上。

| 测试地址 | 精确点 | 15 米缓冲 | 30 米缓冲 | FEMA 分区 | 脆弱性 / 沿海 |
| --- | --- | --- | --- | --- | --- |
| 90-11 183rd St, Hollis | 无 | 1、2 | 1、2 | X 区，风险极低 | 5/5，无沿海风险 |
| 153-10 Peck Ave, Flushing | 无 | 1 | 1、2 | X 区，风险极低 | 5/5，无沿海风险 |
| 61-20 Grand Central Pkwy, Forest Hills | 无 | 无 | 无 | X 区，500 年一遇 | 3/5，风暴潮 3 级 |
| 350 5th Ave, Manhattan（对照） | 无 | 无 | 无 | X 区，风险极低 | 1/5，无沿海风险 |

表中 1 = 轻度积水（4 英寸到 1 英尺），2 = 深度积水（1 英尺以上）。

**改法：** 请求里加 30 米缓冲参数（见下方"请求写法"），界面文字写成"该地址 100 英尺范围内有模拟积水"。

### 2. 开场白的事实不准确

- 交接文档引用的 DOB 链接是 **2025 年 11 月 10 日**的新闻稿，听证会在 2025 年 12 月。市政府一年前就首次提出了地下室合法化。
- **2026 年 12 月 3 日**的新闻（La Voce di New York）是一份修订版提案，新增了 800 到 1,200 平方英尺的"过渡性地下室公寓"类别，听证会在 2027 年 1 月 5 日。
- 两个来源都只说"洪水易发区不符合资格"，没有出现"10 年一遇降雨洪水风险区"这个说法。

**改法：** 台上说"本周市政府公布了新的地下室规则提案，洪水易发区的地下室仍被排除在外"，不要说"两天前市政府提出合法化"。

### 3. 一张照片不等于整份租约

真实租约有十几二十页，披露可能在附页里。只拍一页就说"缺少 3 项披露"会误报。

**改法：** 结果写成"在你上传的页面中未找到"。演示时用一页纸的样本租约。

### 4. 地址解析会悄悄换成别的地址

输入 `920 Cross Bay Boulevard, Queens`，GeoSearch 返回的是 Ozone Park 的 132-44 Cross Bay Blvd，没有任何报错。

**改法：** 界面上显示实际匹配到的地址。演示地址要提前测好。

### 5. 现在就保存备用数据

- 大约 45 次调用里，NYC Open Data 返回过一次 503，FEMA 返回过一次 504。
- 暴雨积水图层托管在一个大学的 ArcGIS Online 账号里，和学生作业放在一起。它不是 Arcadis 或市政府的官方服务，随时可能被改动或删除。
- 该图层只有两个要素（类别 1 和类别 2 各一个）。同一账号下还有 `Extreme_2080_Sea_Level_Rise` 图层。

**改法：** 把演示地址的返回结果存成 JSON 备用。对外称它为"DEP 数据集 `9i7c-xyvv` 的托管副本"，不要说是官方接口。

### 6. 去掉租金乘数

洪水保险每年约 100 美元，摊到每月只多 8 美元，没有说服力。而且"团队自定的乘数"是编出来的数字，经不起追问。

**改法：** 只保留地下室的"财物基本无法投保"红色标记。

## 更有力的讲法

FEMA 的地图把 Hollis 和 Peck Ave 这两个街区都评为"洪水风险极低"（X 区）。那里的房东可以如实对 (a)(b)(c) 三项都答"否"，租约完全合规，却一个字不提暴雨积水。

只有 (d) 项（过往洪水损害）能覆盖到降雨洪水，而 § 231-b 没有任何处罚或救济条款。

所以可以这样讲：**法律问的是错的那张地图，FloodLease 给你看对的那张。**

评委可能会问"房东不理这封邮件怎么办"。回答是：不管房东回不回，租客在签约前已经拿到了风险信息。

## 请求写法

```text
# 暴雨积水：在原请求后面加缓冲参数
&distance=30&units=esriSRUnit_Meter

# 可选的第四个接口：按坐标查 FEMA 洪水分区（对应 § 231-b 的 a、b、c 三项）
GET https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query
    ?geometry=<lon>,<lat>&geometryType=esriGeometryPoint&inSR=4326
    &spatialRel=esriSpatialRelIntersects
    &outFields=FLD_ZONE,ZONE_SUBTY,SFHA_TF&returnGeometry=false&f=json
```

FEMA 接口返回 `FLD_ZONE`（分区）、`ZONE_SUBTY`（子类型）、`SFHA_TF`（是否在 100 年一遇洪泛区）。它偶尔超时，要设超时并准备备用数据。

## 演示地址（实测）

| 用途 | 地址 | 暴雨积水（30 米） | FEMA | 脆弱性 |
| --- | --- | --- | --- | --- |
| 高风险地下室 | 90-20 183rd St, Hollis, Queens | 深度积水 | X 区，风险极低 | 5/5 |
| 对照组 | 110-11 Queens Blvd, Forest Hills, Queens | 无 | X 区，风险极低 | 3/5 |

两个地址都没有沿海风险。

## 还没核实的内容

- **Ida 遇难地点：** 印象中 2021 年的报道提到 Hollis 的 183 街和 Flushing 的 Peck 大道有人死在地下室，但核对的两个网页都没有写具体街道。上台前要确认，或者只说"这个街区长期积水"。
- **Local Law 126 的措辞：** 交接文档说 § 28-507.2 排除"10 年一遇降雨洪水风险区"，没有核对原文。
- **纽约联储的 10% 数字**和 **§ 231-b 的生效日期**（2023 年 6 月 21 日）没有核对。

## 来源

- [NY Real Property Law § 231-b](https://www.nysenate.gov/legislation/laws/RPP/231-B)
- [La Voce di New York，2026-12-03：地下室合法化提案](https://lavocedinewyork.com/en/new-york/2026/12/03/city-proposes-ten-year-path-to-legalize-thousands-of-basement-apartments/)
- [DOB 新闻稿，2025-11-10](https://www.nyc.gov/site/buildings/dob/pr-legalizing-basement.page)
- [NYC GeoSearch 文档](https://labs-geosearch-docs.netlify.app/docs)
- [NYC 洪水脆弱性指数 mrjc-v9pm](https://data.cityofnewyork.us/api/views/mrjc-v9pm)
- [暴雨积水图层（托管副本）](https://services2.arcgis.com/IsDCghZ73NgoYoz5/ArcGIS/rest/services/Moderate_Current_Sea_Levels/FeatureServer)
- [FEMA 国家洪水灾害图层 NFHL](https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer)
- [OpenAI Realtime 文档](https://developers.openai.com/api/docs/guides/realtime)
- [OpenAI Structured Outputs 文档](https://developers.openai.com/api/docs/guides/structured-outputs)
- [ABC7：Ida 与地下室公寓](https://abc7ny.com/amp/post/basement-apartments-ida-flooding-illegal-nyc/11008416/)
