'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.MLTableContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "title": "用Python读懂一张数据表",
 "number": 2,
 "question": "怎样读表、取数，并保持输入与目标对应？",
 "reflection": {
  "question": "第1题 · 表有4列，输入就有4个特征吗：本课表格shape=(8,4)，列为记录编号、土壤湿度、温度、需要浇水。只用湿度和温度预测是否需要浇水时，X应有几行几列，y有几个值？为什么编号和“需要浇水”不一起放进X？请写出A03对应的X和y。",
  "application": "第2题 · 比例要数哪几行：本课湿度为18、27、39、45、50、61、74、86，前4条的需浇水标签为1，其余为0。分别计算湿度>50的比例、湿度≥50的比例、需要浇水的比例，并写清每个分子和分母。它们相同或不同的原因是什么？",
  "reason": "第3题 · 数量没变，为什么配错了：有人只把X中的“温度”一列从小到大排序，湿度列和y仍保持原顺序，认为“行数没变就没有问题”。你同意吗？请用本课某条植物记录说明可能发生的错配，并说明怎样排序或筛行才能保持X与y对应。"
 },
 "cells": [
  {
   "id": "data",
   "title": "① 建立数据表，查看基本信息",
   "code": "import pandas as pd\nfrom io import StringIO\ndf = pd.DataFrame([[\"A01\",18,22,1],[\"A02\",27,25,1],[\"A03\",39,24,1],[\"A04\",45,28,1],[\"A05\",50,23,0],[\"A06\",61,21,0],[\"A07\",74,26,0],[\"A08\",86,23,0]], columns=[\"记录编号\",\"土壤湿度\",\"温度\",\"需要浇水\"])\nprint(df.head(3))\nprint(\"行数、列数：\", df.shape)\nprint(\"各列类型：\", df.dtypes)",
   "requires": [],
   "explain": "DataFrame就是带列名与行索引的数据表。head(3)只查看前3行，不删除其余行；shape=(8,4)包括编号和标签列，不能当作4个输入。",
   "task": "先运行默认代码，核对本格输出与正文计算，再阅读下方解释。",
   "chapter": 4
  },
  {
   "id": "query",
   "title": "② 选列、筛行，看清每一步",
   "code": "print(\"一列：\", df[\"土壤湿度\"].tolist())\nmask = df[\"土壤湿度\"] > 50\nprint(\"逐行是否符合：\", mask.tolist())\nprint(df.loc[mask, [\"记录编号\", \"土壤湿度\"]])",
   "requires": [
    "data"
   ],
   "explain": "一对方括号选列；>逐行生成True/False，loc按这些结果保留对应行。>50不包含50。原索引不连续只是保留原行位置，不是数据丢失。",
   "task": "先运行默认代码，核对本格输出与正文计算，再阅读下方解释。",
   "chapter": 4
  },
  {
   "id": "summary",
   "title": "③ 平均值与类别比例",
   "code": "print(\"平均湿度：\", df[\"土壤湿度\"].mean())\nprint(\"需浇水比例：\", (df[\"需要浇水\"] == 1).mean())",
   "requires": [
    "data"
   ],
   "explain": "mean把数相加除以数量；标签比较产生True/False，求平均就是符合条件比例。这是已有数据统计，没有训练或预测。",
   "task": "先运行默认代码，核对本格输出与正文计算，再阅读下方解释。",
   "chapter": 4
  },
  {
   "id": "xy",
   "title": "④ 分清输入X和目标y",
   "code": "X = df[[\"土壤湿度\", \"温度\"]]\ny = df[\"需要浇水\"]\nprint(\"X和y形状：\", X.shape, y.shape)\nprint(\"第3条输入、目标：\", X.iloc[2].tolist(), y.iloc[2])",
   "requires": [
    "data"
   ],
   "explain": "两对方括号取多列形成表，X为8×2；y是一列8个值。iloc[2]是第3行，Python从0编号。编号和答案列都不进输入。",
   "task": "先运行默认代码，核对本格输出与正文计算，再阅读下方解释。",
   "chapter": 4
  },
  {
   "id": "csv",
   "title": "选学：读取自己的小型CSV",
   "code": "practice_csv = \"记录编号,包裹重量kg,运送距离m,实际运送时间min\\nP01,0.5,100,4\\nP02,1,200,6\\nP03,1.5,150,5\\nP04,2,300,8\\nP05,3,250,7\\nP06,4,400,10\\n\"\npractice = pd.read_csv(StringIO(practice_csv))\nprint(practice.head())\nprint(\"练习表形状：\", practice.shape)",
   "requires": [
    "data"
   ],
   "explain": "默认已放入校园快递表，可直接运行；也可上传小型CSV把文本写入本格。此处只读取和查看，不训练模型。",
   "task": "先运行默认代码，核对本格输出与正文计算，再阅读下方解释。",
   "chapter": 4,
   "optional": true
  }
 ],
 "chapters": [
  {
   "title": "先读懂行、列与编号",
   "short": "认识一张表",
   "html": "<p class=\"ml-lead\">交给模型前，先确认每一行是什么观察、每一列是什么含义。</p><p>沿用植物记录思路，增加温度与编号，共8条课堂模拟记录。1/0表示两类，不是水量。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>记录编号</th><th>土壤湿度</th><th>温度</th><th>需要浇水</th></tr></thead><tbody><tr><td>A01</td><td>18</td><td>22</td><td>1</td></tr><tr><td>A02</td><td>27</td><td>25</td><td>1</td></tr><tr><td>A03</td><td>39</td><td>24</td><td>1</td></tr><tr><td>A04</td><td>45</td><td>28</td><td>1</td></tr><tr><td>A05</td><td>50</td><td>23</td><td>0</td></tr><tr><td>A06</td><td>61</td><td>21</td><td>0</td></tr><tr><td>A07</td><td>74</td><td>26</td><td>0</td></tr><tr><td>A08</td><td>86</td><td>23</td><td>0</td></tr></tbody></table></div><p>每行是一条样本。湿度、温度是输入候选，需浇水是目标，编号只用于查找。pandas会另有默认行索引0～7，索引2表示第3行，与编号A03不是一回事。</p>",
   "duration": "8分钟"
  },
  {
   "title": "读表、选列与筛行，分别在做什么？",
   "short": "从表到Python",
   "html": "<p class=\"ml-lead\">DataFrame可以理解为“带列名和行索引的表”。先把一个问题翻译成明确的取数规则。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>写法</th><th>含义</th></tr></thead><tbody><tr><td>df.head(3)</td><td>查看前3行，不删数据</td></tr><tr><td>df.shape</td><td>行数与列数，本例(8,4)</td></tr><tr><td>df.dtypes</td><td>程序把各列存成什么类型</td></tr><tr><td>df[&quot;土壤湿度&quot;]</td><td>选择一列</td></tr><tr><td>df[&quot;土壤湿度&quot;] &gt; 50</td><td>每行分别判断是否严格超过50</td></tr></tbody></table></div><div id=\"mltReadingVisual\" data-mlt-visual-slot></div><p>数字也可能只是类别编号；“是数值类型”不自动等于适合当连续特征。查表是在读已有数据，不是让模型预测未知结果。</p>",
   "duration": "8分钟"
  },
  {
   "title": "平均值与比例，怎样从表里算？",
   "short": "手算统计量",
   "html": "<p class=\"ml-lead\">先说清平均哪一批记录，再求和、除以数量；比例也要说清分子和分母。</p><div class=\"ml-math\" data-tex=\"\\bar x=\\frac{18+27+39+45+50+61+74+86}{8}=\\frac{400}{8}=50\">\\bar x=\\frac{18+27+39+45+50+61+74+86}{8}=\\frac{400}{8}=50</div><p>平均湿度50不表示每盆都是50。湿度>50筛出3条，比例3/8；需浇水标签为1有4条，比例4/8=50%。两种条件分子不同，不能混用。</p><div class=\"ml-math\" data-tex=\"\\text{类别1比例}=\\frac{\\text{标签1条数}}{\\text{总条数}}=\\frac48=50\\%\">\\text{类别1比例}=\\frac{\\text{标签1条数}}{\\text{总条数}}=\\frac48=50\\%</div><p>统计全部8条与统计筛选后3条是两个问题。使用mean之前，先检查是否有缺失或文字，下一课再学修复。</p>",
   "duration": "8分钟"
  },
  {
   "title": "X和y，为什么必须保持行配对？",
   "short": "准备模型输入",
   "html": "<p class=\"ml-lead\">X告诉模型已知什么，y告诉训练时要预测什么。两者必须来自同一批、同顺序的记录。</p><div class=\"ml-math\" data-tex=\"X=\\begin{pmatrix}18&amp;22\\\\27&amp;25\\\\\\vdots&amp;\\vdots\\\\86&amp;23\\end{pmatrix}_{8\\times2},\\qquad y=\\begin{pmatrix}1\\\\1\\\\\\vdots\\\\0\\end{pmatrix}_{8\\times1}\">X=\\begin{pmatrix}18&amp;22\\\\27&amp;25\\\\\\vdots&amp;\\vdots\\\\86&amp;23\\end{pmatrix}_{8\\times2},\\qquad y=\\begin{pmatrix}1\\\\1\\\\\\vdots\\\\0\\end{pmatrix}_{8\\times1}</div><p>矩阵在这里就是数字按行列排好。数学把y写成列向量，pandas单列在Python里shape为(8,)；它仍是8个一一对应的目标。第3条X=[39,24]，y=1。</p><p>不能把“需要浇水”同时放进X：预测新植物时这个答案还未知。也不要单独排序一列再与原目标拼接。此处只准备数据，没有训练模型或计算准确率。</p>",
   "duration": "8分钟"
  },
  {
   "title": "四格短Python，读表并取出X与y",
   "short": "用代码核对",
   "html": "<p class=\"ml-lead\">代码已写好，按顺序运行。先核对默认结果，再只改一个数；每格下方解释语句含义。</p><div id=\"mltPythonControls\"></div><div data-mlt-code-slot=\"data\"></div><div data-mlt-code-slot=\"query\"></div><div data-mlt-code-slot=\"summary\"></div><div data-mlt-code-slot=\"xy\"></div><details class=\"ml-deeper\" ><summary>选学：读取自己的小型CSV（选学）</summary><div data-mlt-code-slot=\"csv\"></div></details><details class=\"ml-deeper\" ><summary>选学：上传CSV，替换练习代码的数据</summary><p>选择UTF-8、逗号分隔的小型CSV，第一行是列名。文件仅在本页处理，文本会明确写入上面的选学代码；主线植物表不变。</p><input type=\"file\" accept=\".csv,text/csv\" data-mlt-csv-file><p id=\"mltCSVState\" role=\"status\">默认练习表已写好，可直接展开运行，不必上传。</p></details><div id=\"mltReflection\"></div><section class=\"ml-finish\"><h3>学完带走讲义与记录</h3><p>客户端无需安装Python，运行资源随网站和便携版提供。Notebook含讲义、公式、代码与实际输出；TXT按题目和已保存的回答排版，方便交给老师。下载TXT前请先保存说明；菜单往返留草稿，刷新会清空。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-mlt-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-mlt-action=\"notes-download\">下载学习记录 .txt</button></div></section>",
   "duration": "12分钟"
  }
 ],
 "reference": {
  "rows": [
   [
    "A01",
    18,
    22,
    1
   ],
   [
    "A02",
    27,
    25,
    1
   ],
   [
    "A03",
    39,
    24,
    1
   ],
   [
    "A04",
    45,
    28,
    1
   ],
   [
    "A05",
    50,
    23,
    0
   ],
   [
    "A06",
    61,
    21,
    0
   ],
   [
    "A07",
    74,
    26,
    0
   ],
   [
    "A08",
    86,
    23,
    0
   ]
  ],
  "sum": 400
 },
 "visual": {
  "title": "分步配表：一行、一列、筛行与X/y",
  "note": "同一张固定植物表，只改变观察方式，不训练模型。",
  "frames": [
   {
    "title": "一行：一次完整观察",
    "svg": "",
    "body": "<div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>记录编号</th><th>土壤湿度</th><th>温度</th><th>需要浇水</th></tr></thead><tbody><tr><td>A03</td><td>39</td><td>24</td><td>1</td></tr></tbody></table></div><p>A03、湿度39、温度24、标签1属于同一条记录，不能各列分别排序后再拼起来。</p>"
   },
   {
    "title": "一列：一种字段",
    "svg": "",
    "body": "<div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>湿度x</th></tr></thead><tbody><tr><td>18</td></tr><tr><td>27</td></tr><tr><td>39</td></tr><tr><td>45</td></tr><tr><td>50</td></tr><tr><td>61</td></tr><tr><td>74</td></tr><tr><td>86</td></tr></tbody></table></div><p>选出一列湿度，得到8个读数；选列没有重新训练或改变标签。</p>"
   },
   {
    "title": "筛行：湿度严格大于50",
    "svg": "",
    "body": "<div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>湿度</th><th>&gt;50？</th></tr></thead><tbody><tr><td>A01</td><td>18</td><td>不保留</td></tr><tr><td>A02</td><td>27</td><td>不保留</td></tr><tr><td>A03</td><td>39</td><td>不保留</td></tr><tr><td>A04</td><td>45</td><td>不保留</td></tr><tr><td>A05</td><td>50</td><td>不保留</td></tr><tr><td>A06</td><td>61</td><td>保留</td></tr><tr><td>A07</td><td>74</td><td>保留</td></tr><tr><td>A08</td><td>86</td><td>保留</td></tr></tbody></table></div><p>保留A06/A07/A08。读数50不符合“>50”。</p>"
   },
   {
    "title": "X与y：对应的行必须一起走",
    "svg": "",
    "body": "<div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>输入湿度</th><th>输入温度</th><th>目标y</th></tr></thead><tbody><tr><td>18</td><td>22</td><td>1</td></tr><tr><td>27</td><td>25</td><td>1</td></tr><tr><td>39</td><td>24</td><td>1</td></tr><tr><td>45</td><td>28</td><td>1</td></tr><tr><td>50</td><td>23</td><td>0</td></tr><tr><td>61</td><td>21</td><td>0</td></tr><tr><td>74</td><td>26</td><td>0</td></tr><tr><td>86</td><td>23</td><td>0</td></tr></tbody></table></div><p>X有8行2列，y有8个标签；同一行始终对应同一次观察。</p>"
   }
  ]
 }
}));
