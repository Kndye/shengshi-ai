'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.MLProbabilityContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "cells": [
  {
   "id": "data",
   "chapter": 3,
   "title": "① 把40条记录汇成一张计数表",
   "requires": [],
   "task": "运行，核对两行、两列及总数40。",
   "explain": "行依次是广告、通知；列依次是含免费、不含免费。每个数表示消息条数，与正文的40条模拟记录相同。sum把表中数字相加；这里没有训练分类器。",
   "code": "import numpy as np\ncounts = np.array([[8,2],[6,24]])  # 行：广告/通知；列：含免费/不含免费\nprint(\"计数表：\", counts)\nprint(\"消息总数：\", counts.sum())"
  },
  {
   "id": "conditional",
   "chapter": 3,
   "title": "② 同一个分子，为什么有两个结果？",
   "requires": [
    "data"
   ],
   "task": "运行，核对先验25%、广告中含免费80%、含免费中广告57.1%。",
   "explain": "counts[0]取广告行，counts[:,0]取含免费列；[0,0]是广告且含免费的8条。分母选择不同，问的就是不同问题。这里直接用默认有记录的组求比例。",
   "code": "ad_count = counts[0].sum()\nfree_count = counts[:, 0].sum()\nprior = ad_count / counts.sum()\ndirect = counts[0, 0] / free_count\nprint(\"广告原比例：\", f\"{prior:.1%}\")\nprint(\"广告中含免费：\", f\"{counts[0, 0] / ad_count:.1%}\")\nprint(\"含免费中是广告：\", f\"{direct:.1%}\")"
  },
  {
   "id": "bayes",
   "chapter": 3,
   "title": "③ 用贝叶斯公式核对",
   "requires": [
    "conditional"
   ],
   "task": "运行，看公式是否与直接数8/14一致。",
   "explain": "ad_rate、notice_rate分别是两类内部含免费的比例。分母free_rate把两条互斥来源加起来，不需要假设关键词与类别独立；分母为0时条件比例无法定义。",
   "code": "ad_rate = counts[0, 0] / ad_count\nnotice_rate = counts[1, 0] / counts[1].sum()\nfree_rate = prior * ad_rate + (1 - prior) * notice_rate\nposterior = prior * ad_rate / free_rate if free_rate > 0 else None\nprint(\"贝叶斯结果：\", f\"{posterior:.1%}\" if posterior is not None else \"无法计算\")\nprint(\"与直接计数相同：\", posterior is not None and np.isclose(posterior, direct))"
  },
  {
   "id": "absence",
   "chapter": 3,
   "title": "④ 不含“免费”，重新选范围",
   "requires": [
    "bayes"
   ],
   "task": "先运行核对2/26；将has_free=False改成True，再只运行本格，核对8/14。",
   "explain": "has_free决定查第0列还是第1列。没有免费时，用两类内部各自的1减原比例，重新代入公式；不能用1减57.1%。输出来自当前代码，不改正文参考表。",
   "code": "has_free = False  # 改成True，查看含“免费”\ncolumn = 0 if has_free else 1\na, b = (ad_rate, notice_rate) if has_free else (1 - ad_rate, 1 - notice_rate)\ntotal = prior * a + (1 - prior) * b\nanswer = prior * a / total if total > 0 else None\nprint(\"直接计数：\", counts[0, column], \"/\", counts[:, column].sum())\nprint(\"公式结果：\", f\"{answer:.1%}\" if answer is not None else \"无法计算\")"
  }
 ],
 "chapters": [
  {
   "title": "概率，先看在什么范围里数",
   "short": "从比例到概率",
   "duration": "6分钟",
   "html": "<p class=\"ml-lead\">“这条消息像广告吗？”回答之前，先把两件事分清：原来广告有多少，以及新线索改变了什么。</p><p>本课有40条已标注的模拟消息，分为广告10条、正常通知30条。每条再记录是否含“免费”，汇成下面的表：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>类别</th><th>含免费</th><th>不含免费</th><th>合计</th></tr></thead><tbody><tr><td>广告</td><td>8</td><td>2</td><td>10</td></tr><tr><td>通知</td><td>6</td><td>24</td><td>30</td></tr><tr><td>合计</td><td>14</td><td>26</td><td>40</td></tr></tbody></table></div><p>例如“免费领取体验券，限时促销”是本例广告；“图书馆免费借阅规则已更新”是本例通知。关键词相同，类别可以不同。</p><p>若从这40条中等可能抽一条，还没有看内容，抽到广告的概率就是广告条数÷总条数：</p><div class=\"ml-math\" data-tex=\"P(A)=\\frac{10}{40}=0.25=25\\%\">P(A)=\\frac{10}{40}=0.25=25\\%</div><p>A表示“是广告”，P(A)读作“A发生的概率”。看线索前的概率叫<b>先验概率</b>。通知是另一类，所以P(通知)=30/40=75%，两类相加为1。</p><div class=\"ml-note\">本课在固定记录中等可能抽样，概率可直接由条数计算。用于真实新消息时，这些只是根据模拟数据得到的比例，不能保证真实来源相同；概率也不是分类准确率。</div>"
  },
  {
   "title": "两个条件概率，分母为什么不同？",
   "short": "分清已知条件",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">“广告中有多少含免费”和“含免费中有多少广告”，分子都是8，分母却不同。</p><h3>1. 已知是广告，只看广告行</h3><p>把范围限制到10条广告，其中8条含免费：</p><div class=\"ml-math\" data-tex=\"P(F\\mid A)=\\frac{8}{10}=80\\%\">P(F\\mid A)=\\frac{8}{10}=80\\%</div><p>F表示“含免费”；竖线“|”读作“已知”，右边A限定我们在哪一组中数。P(F|A)就是“已知是广告，含免费的概率”。</p><h3>2. 已知含免费，只看含免费列</h3><p>这次范围是14条含免费消息，其中8条广告、6条通知：</p><div class=\"ml-math\" data-tex=\"P(A\\mid F)=\\frac{8}{14}\\approx57.1\\%\">P(A\\mid F)=\\frac{8}{14}\\approx57.1\\%</div><p>新消息已知含“免费”，我们要问的是第二个问题，不能把80%直接倒过来使用。看到线索后的概率叫<b>后验概率</b>：本例从25%更新为约57.1%，仍不表示它一定是广告。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>要问什么</th><th>分母范围</th><th>分子</th><th>结果</th></tr></thead><tbody><tr><td>广告中含免费？</td><td>10条广告</td><td>其中8条含免费</td><td>8/10=80%</td></tr><tr><td>含免费中是广告？</td><td>14条含免费消息</td><td>其中8条广告</td><td>8/14≈57.1%</td></tr></tbody></table></div><h3>3. 把“限定范围再数”写成公式</h3><p>记A∩F为“既是广告，又含免费”，∩表示同时发生。它在全部消息中占8/40；含免费占14/40。条件概率就是两者的比：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}P(A\\mid F)&amp;=\\frac{8}{14}\\\\&amp;=\\frac{8/40}{14/40}\\\\&amp;=\\frac{P(A\\cap F)}{P(F)}\\end{aligned}\">\\begin{aligned}P(A\\mid F)&amp;=\\frac{8}{14}\\\\&amp;=\\frac{8/40}{14/40}\\\\&amp;=\\frac{P(A\\cap F)}{P(F)}\\end{aligned}</div><p>分子分母同除以40，比例不变，便从条数写成概率。一般要求P(F)&gt;0；如果一条含免费消息都没有，就不能从这份记录算出“含免费时”的比例。</p>"
  },
  {
   "title": "从条件概率，推到贝叶斯公式",
   "short": "一步步推导更新",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">贝叶斯公式把“广告中含免费的比例”，结合广告原比例，换算成“含免费中广告的比例”。它是前面计数关系的另一种写法。</p><h3>1. 先求“广告且含免费”</h3><p>全部40条中，广告占10/40；这10条广告中，含免费的占8/10。相乘时中间的10约掉，得到8/40：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}P(A)P(F\\mid A)&amp;=\\frac{10}{40}\\times\\frac{8}{10}\\\\&amp;=\\frac{8}{40}=P(A\\cap F)\\end{aligned}\">\\begin{aligned}P(A)P(F\\mid A)&amp;=\\frac{10}{40}\\times\\frac{8}{10}\\\\&amp;=\\frac{8}{40}=P(A\\cap F)\\end{aligned}</div><p>因此，联合概率可以写成“原概率×这一类内部出现线索的概率”。同理，通知且含免费占(30/40)×(6/30)=6/40。</p><h3>2. 再求“所有含免费”</h3><p>用¬A表示“不是广告”，本课就是通知。每条含免费消息只可能来自广告或通知，两组互不重叠、合起来完整覆盖，所以可以相加：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}P(F)&amp;=P(A\\cap F)+P(\\neg A\\cap F)\\\\&amp;=P(A)P(F\\mid A)\\\\&amp;\\quad+P(\\neg A)P(F\\mid\\neg A)\\\\&amp;=0.25\\times0.8+0.75\\times0.2\\\\&amp;=0.35=\\frac{14}{40}\\end{aligned}\">\\begin{aligned}P(F)&amp;=P(A\\cap F)+P(\\neg A\\cap F)\\\\&amp;=P(A)P(F\\mid A)\\\\&amp;\\quad+P(\\neg A)P(F\\mid\\neg A)\\\\&amp;=0.25\\times0.8+0.75\\times0.2\\\\&amp;=0.35=\\frac{14}{40}\\end{aligned}</div><p>这里的0.2=6/30，是通知中含免费的比例；P(¬A)=1−P(A)=0.75。这样的“分来源再加总”，叫<b>全概率公式</b>，没有假设类别与关键词独立。</p><h3>3. 代回条件概率公式</h3><p>把第一步的分子、第二步的分母代入P(A|F)=P(A∩F)/P(F)：</p><div class=\"ml-math\" data-tex=\"\\boxed{P(A\\mid F)=\\frac{P(A)P(F\\mid A)}{P(A)P(F\\mid A)+P(\\neg A)P(F\\mid\\neg A)}}\">\\boxed{P(A\\mid F)=\\frac{P(A)P(F\\mid A)}{P(A)P(F\\mid A)+P(\\neg A)P(F\\mid\\neg A)}}</div><div class=\"ml-math\" data-tex=\"\\begin{aligned}P(A\\mid F)&amp;=\\frac{0.25\\times0.8}{0.25\\times0.8+0.75\\times0.2}\\\\&amp;=\\frac{0.20}{0.35}=\\frac{8}{14}\\approx57.1\\%\\end{aligned}\">\\begin{aligned}P(A\\mid F)&amp;=\\frac{0.25\\times0.8}{0.25\\times0.8+0.75\\times0.2}\\\\&amp;=\\frac{0.20}{0.35}=\\frac{8}{14}\\approx57.1\\%\\end{aligned}</div><p>上面只算“广告且含免费”，下面包括“所有含免费”。这就是贝叶斯公式：<b>把先验与线索结合，得到后验</b>，与直接数8/14一致。</p><details class=\"ml-deeper\"><summary>通用写法中，每个符号是什么意思？</summary><div class=\"ml-math\" data-tex=\"P(A\\mid F)=\\frac{P(F\\mid A)P(A)}{P(F)}\">P(A\\mid F)=\\frac{P(F\\mid A)P(A)}{P(F)}</div><p>P(A)是先验；P(F|A)是广告这一类出现线索的概率，常叫似然；P(F)是全部消息出现线索的概率，用来确定分母；P(A|F)是后验。相乘不是假定A和F独立，而是从条件概率的定义推出。</p><p>若两者独立，P(F|A)=P(F)，代入才会得到P(A|F)=P(A)，线索不改变判断。本例0.8≠0.35，所以不独立。</p></details><h3>4. 原来广告多不多，也影响后验</h3><p>另设三种来源，各100条消息；均假设广告80%、通知20%含免费，只改变原来广告数量：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>广告/全部</th><th>含免费广告</th><th>含免费通知</th><th>含免费中广告比例</th></tr></thead><tbody><tr><td>10/100</td><td>8</td><td>18</td><td>8/26≈30.8%</td></tr><tr><td>25/100</td><td>20</td><td>15</td><td>20/35≈57.1%</td></tr><tr><td>50/100</td><td>40</td><td>10</td><td>40/50≈80.0%</td></tr></tbody></table></div><p>例如10条广告、90条通知时，含免费的是8条广告和18条通知，所以8/26≈30.8%。同样的线索，不能脱离原来的类别比例；真实来源变了，类内关键词比例也可能一起变。</p><details class=\"ml-deeper\"><summary>不含“免费”，为什么不是1−57.1%？</summary><p>¬F表示“不含免费”。我们要换到另外26条消息中数：2条广告、24条通知，所以P(A|¬F)=2/26≈7.7%。</p><p>先在每一类内部取补集，再重新代公式：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}P(\\neg F\\mid A)&amp;=1-0.8=0.2\\\\P(\\neg F\\mid\\neg A)&amp;=1-0.2=0.8\\end{aligned}\">\\begin{aligned}P(\\neg F\\mid A)&amp;=1-0.8=0.2\\\\P(\\neg F\\mid\\neg A)&amp;=1-0.2=0.8\\end{aligned}</div><div class=\"ml-math\" data-tex=\"\\begin{aligned}P(A\\mid\\neg F)&amp;=\\frac{0.25\\times0.2}{0.25\\times0.2+0.75\\times0.8}\\\\&amp;=\\frac{0.05}{0.65}=\\frac{2}{26}\\approx7.7\\%\\end{aligned}\">\\begin{aligned}P(A\\mid\\neg F)&amp;=\\frac{0.25\\times0.2}{0.25\\times0.2+0.75\\times0.8}\\\\&amp;=\\frac{0.05}{0.65}=\\frac{2}{26}\\approx7.7\\%\\end{aligned}</div><p>1−57.1%求的是P(通知|含免费)，仍在含免费组里；P(广告|不含免费)换了已知条件，分母也变了，因此两者不同。</p></details>"
  },
  {
   "title": "四格短Python，核对计数和公式",
   "short": "用代码核对",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">计数表 → 两个条件比例 → 贝叶斯核对 → 换成不含免费。代码已写好，按顺序运行。</p><p>本课只从已知记录数比例，不训练分类器。正文是固定示例的参考计算，下面显示当前代码实际输出；修改代码不会改正文参考表。</p><div id=\"mlp9PythonControls\"></div><div data-mlp9-code-slot=\"data\"></div><div data-mlp9-code-slot=\"conditional\"></div><div data-mlp9-code-slot=\"bayes\"></div><div data-mlp9-code-slot=\"absence\"></div><div id=\"mlp9Reflection\"></div><section class=\"ml-finish\"><h3>学完带走讲义与记录</h3><p>填写并点击“保存这份说明”后，再下载学习记录TXT交给老师。TXT包含题目、学生信息和已保存回答；Notebook保留完整讲义、代码与实际输出。</p><p>无需安装Python，资源由网站本地提供。Notebook包含完整正文、推导、参考表、当前代码与真实输出。菜单往返留草稿，刷新重来，需要留存请在这里下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-mlp9-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-mlp9-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reference": {
  "counts": [
   [
    8,
    2
   ],
   [
    6,
    24
   ]
  ],
  "prior": 0.25,
  "forward": 0.8,
  "posterior": 0.5714285714285714,
  "absence": 0.07692307692307693,
  "sources": [
   {
    "ads": 10,
    "notices": 90,
    "adFree": 8,
    "noticeFree": 18,
    "prior": 0.1,
    "adRate": 0.8,
    "noticeRate": 0.2,
    "adJoint": 0.08000000000000002,
    "noticeJoint": 0.18000000000000002,
    "total": 0.26,
    "posterior": 0.30769230769230776
   },
   {
    "ads": 25,
    "notices": 75,
    "adFree": 20,
    "noticeFree": 15,
    "prior": 0.25,
    "adRate": 0.8,
    "noticeRate": 0.2,
    "adJoint": 0.2,
    "noticeJoint": 0.15000000000000002,
    "total": 0.35000000000000003,
    "posterior": 0.5714285714285714
   },
   {
    "ads": 50,
    "notices": 50,
    "adFree": 40,
    "noticeFree": 10,
    "prior": 0.5,
    "adRate": 0.8,
    "noticeRate": 0.2,
    "adJoint": 0.4,
    "noticeJoint": 0.1,
    "total": 0.5,
    "posterior": 0.8
   }
  ]
 },
 "reflection": {
  "question": "第1题 · 同样8条，分母为什么不同：40条消息中有10条广告、30条通知；含“免费”的分别有8条广告、6条通知。请分别计算“广告中含免费的概率”和“含免费消息中是广告的概率”，写清各自的分子、分母，并说明为什么不能把前者直接当成后者。",
  "application": "第2题 · 没有免费，还可能是广告吗：沿用上题记录，广告有2条不含免费，通知有24条不含免费。请算出已知不含免费时是广告的概率。它是否等于1−P(广告|含免费)？请用两次限定的消息范围解释，不能只给一个百分数。",
  "reason": "第3题 · 相同线索，不同来源：换一个来源，共100条消息，广告10条、通知90条；仍假设广告中80%、通知中20%含免费。请先算含免费的广告与通知各有几条，再算含免费时是广告的概率。为什么与第一题的结果不同？看到“免费”是否足以认定是广告？"
 },
 "number": 9,
 "title": "概率：怎样根据线索更新判断？"
}));
