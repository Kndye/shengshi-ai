'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNHiddenContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "number": 3,
 "title": "隐藏层到底做了什么？",
 "series": "神经网络与生成",
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 放入四种按钮输入与任务答案",
   "requires": [],
   "task": "把每一行对应到亮灯任务表。1表示按下或应该亮，0表示松开或不亮。",
   "explain": "X每行是一种按钮输入，两列是左、右按钮；y是真实任务要求。后面的隐藏层只读取X，不读取y。",
   "code": "import numpy as np\nX = np.array([[0, 0], [1, 0], [0, 1], [1, 1]])\ny = np.array([0, 1, 1, 0])\nprint(\"输入：\\n\", X, \"；任务答案：\", y)"
  },
  {
   "id": "hidden",
   "chapter": 4,
   "title": "② 两个隐藏神经元各算一条线索",
   "requires": [
    "data"
   ],
   "task": "核对两种不亮输入为什么得到相同的隐藏表示。",
   "explain": "X[:,0]取左按钮整列，X[:,1]取右按钮整列；np.maximum逐个保留差值的正数部分。这些权重由人指定，没有训练。",
   "code": "h1 = np.maximum(0, X[:, 0] - X[:, 1])\nh2 = np.maximum(0, X[:, 1] - X[:, 0])\nH = np.column_stack([h1, h2])\nprint(\"隐藏表示[h1, h2]：\\n\", H)"
  },
  {
   "id": "output",
   "chapter": 4,
   "title": "③ 汇总线索，逐行核对判断",
   "requires": [
    "hidden"
   ],
   "task": "先看每行概率，再与任务答案比较，不把88.1%当准确率。",
   "explain": "输出层先算4h1+4h2-2，再经Sigmoid。达到50%判亮；for逐行打印，mean统计这四种规定输入的判对比例，不代表新任务表现。",
   "code": "z = 4 * h1 + 4 * h2 - 2\np = 1 / (1 + np.exp(-z))\npredicted = (p >= .5).astype(int)\nfor row, target, probability, guess in zip(X, y, p, predicted):\n    print(row, \"答案：\", target, \"；概率：\", f\"{probability:.1%}\", \"；判断：\", guess)\nprint(\"四种规定输入判对比例：\", f\"{np.mean(predicted == y):.0%}\")"
  }
 ],
 "chapters": [
  {
   "short": "一条直线的局限",
   "title": "为什么一个神经元解决不了？",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">左、右各有一个按钮。恰好一人按下时，中心灯才应该亮；都没按、都按下时，都不亮。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">左按钮x₁</th><th scope=\"col\">右按钮x₂</th><th scope=\"col\">任务要求y</th></tr></thead><tbody><tr><td>0：松开</td><td>0：松开</td><td>0：不亮</td></tr><tr><td>1：按下</td><td>0：松开</td><td>1：亮</td></tr><tr><td>0：松开</td><td>1：按下</td><td>1：亮</td></tr><tr><td>1：按下</td><td>1：按下</td><td>0：不亮</td></tr></tbody></table></div><p>这叫<b>XOR（异或）</b>：两者不一样时输出1。输入只有0或1；这里的任务规则已知，不需要采集照片或下载模型。</p><p>第1课的单个神经元先算z=w₁x₁+w₂x₂+b，再经过Sigmoid。采用50%门槛，p≥0.5等价于z≥0；分界z=0是一条直线。</p><div class=\"ml-math\" data-tex=\"p=\\sigma(w_1x_1+w_2x_2+b),\\qquad p\\ge0.5\\Longleftrightarrow w_1x_1+w_2x_2+b\\ge0\"></div><div id=\"nnh3LineVisual\"></div><p>两个应该亮的点位于正方形的一组对角，两个不亮的点位于另一组对角。转动直线可以改变谁分错，但无法让四种输入全部正确。</p><details class=\"ml-deeper\"><summary>数学证明：为什么任意一条直线都不行？</summary><p>按“分数≥0判亮，否则不亮”的约定。假设四种输入都正确，记各自分数为s₀₀、s₁₀、s₀₁、s₁₁：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}s_{00}&amp;=b&lt;0\\\\s_{10}&amp;=w_1+b\\ge0\\\\s_{01}&amp;=w_2+b\\ge0\\\\s_{11}&amp;=w_1+w_2+b&lt;0\\end{aligned}\"></div><p>两个亮点的分数相加非负，两个不亮点的分数相加却应为负；但它们展开后是同一个式子：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}s_{10}+s_{01}&amp;=w_1+w_2+2b\\ge0\\\\s_{00}+s_{11}&amp;=w_1+w_2+2b&lt;0\\end{aligned}\"></div><p>同一个数不可能同时≥0和&lt;0，产生矛盾。证明针对本课的“单次加权求和＋Sigmoid＋50%门槛”，不是说任何人为设计的复杂单元都不能处理异或。</p></details>"
  },
  {
   "short": "隐藏层分工",
   "title": "两个神经元，各找一种线索",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">把两个神经元放在输入与最终输出之间，各自寻找一种“只有一边按下”的线索。</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}h_1&amp;=\\operatorname{ReLU}(x_1-x_2)\\\\h_2&amp;=\\operatorname{ReLU}(x_2-x_1)\\end{aligned}\"></div><p>ReLU保留正数部分。h₁的输入权重为(1,−1)、偏置0；h₂的输入权重为(−1,1)、偏置0。这是<b>人为构造的一组参数</b>，尚未用数据训练。</p><p>在本课0/1输入中：h₁寻找“左按右不按”，h₂寻找“右按左不按”。两个按钮都相同时，两条线索都为0。</p><h3>以输入(1,0)逐步计算</h3><div class=\"ml-math\" data-tex=\"\\begin{aligned}h_1&amp;=\\max(0,1-0)=1\\\\h_2&amp;=\\max(0,0-1)=0\\end{aligned}\"></div><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">原始输入(x₁,x₂)</th><th scope=\"col\">第一条线索h₁</th><th scope=\"col\">第二条线索h₂</th></tr></thead><tbody><tr><td>(0,0)</td><td>0</td><td>0</td></tr><tr><td>(1,0)</td><td>1</td><td>0</td></tr><tr><td>(0,1)</td><td>0</td><td>1</td></tr><tr><td>(1,1)</td><td>0</td><td>0</td></tr></tbody></table></div><p class=\"ml-note\"><b>隐藏层把原始输入重新表达成内部线索。</b>“隐藏”指它位于输入与最终输出之间，不是不能查看。h₁、h₂由输入计算出来，没有增加传感器，也没有读取任务答案y。</p><p>这里的线索名称是我们根据人为参数解释的。真实训练得到的隐藏神经元，不一定每个都能对应这样清楚的一句人话。</p>"
  },
  {
   "short": "输出层汇总",
   "title": "输出神经元怎样汇总线索？",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">只要两条隐藏线索中有一条为1，就应该亮灯。先用它们的和作判断，再写成输出神经元的公式。</p><div class=\"ml-math\" data-tex=\"h_1+h_2\\ge0.5\"></div><p>本课隐藏输出只有(0,0)、(1,0)、(0,1)，所以和只有0或1。0.5放在二者中间，就能分开亮与不亮。移项后乘一个正数4，不改变正负：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}z&amp;=4(h_1+h_2-0.5)\\\\&amp;=4h_1+4h_2-2\\\\p&amp;=\\sigma(z)=\\frac{1}{1+e^{-z}}\\end{aligned}\"></div><p>这就得到输出权重(4,4)与偏置−2。<b>4不是唯一正确值</b>：乘正数都不会改变这道分界，但会改变分数幅度和Sigmoid概率；改成0或负数就不是同样的判断。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">隐藏线索之和</th><th scope=\"col\">判断分数z</th><th scope=\"col\">Sigmoid代入</th><th scope=\"col\">50%门槛判断</th></tr></thead><tbody><tr><td>0</td><td>4×0−2=−2</td><td>1/(1+e²)≈11.9%</td><td>不亮</td></tr><tr><td>1</td><td>4×1−2=2</td><td>1/(1+e⁻²)≈88.1%</td><td>亮</td></tr></tbody></table></div><p>例如(0,1)先得到(h₁,h₂)=(0,1)，再算z=4×0+4×1−2=2，p≈88.1%，判断亮。</p><p class=\"ml-note\"><b>88.1%是本条输入的模型概率估计，不是准确率。</b>用这组人为参数，对四种规定输入可以判对4/4。四种0/1组合已覆盖本任务的全部输入，不能把这个结果推广到照片、连续读数或其他任务。</p>"
  },
  {
   "short": "看见线索变换",
   "title": "隐藏层怎样让问题变得好分？",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">左图看按钮原始坐标(x₁,x₂)，右图看隐藏线索坐标(h₁,h₂)。选一种输入，再按“下一步”看它怎样被重新表达。</p><div id=\"nnh3RepresentationVisual\"></div><p>左图对角交错，直线分不开；经过ReLU后，右图的亮点在(1,0)、(0,1)，不亮点都在(0,0)，可以用h₁+h₂=0.5分开。<b>输入(0,0)与(1,1)映到同一个位置</b>，并不是少了记录；它们本来就都要求不亮，合并不会妨碍这项判断。</p><h3>去掉隐藏层的ReLU，会怎样？</h3><div class=\"ml-math\" data-tex=\"\\begin{aligned}h_1&amp;=x_1-x_2,\\qquad h_2=x_2-x_1\\\\h_1+h_2&amp;=(x_1-x_2)+(x_2-x_1)=0\\\\z&amp;=4\\times0-2=-2\\end{aligned}\"></div><p>两项完全抵消，四种输入都判不亮，只符合其中两种要求。不是隐藏层这个名字产生作用，而是它计算了有用的非线性表示，再交给输出层组合。配图展示的是固定规则的前向计算，不是训练动画。</p>"
  },
  {
   "short": "代码与作答",
   "title": "三格短Python核对，再独立解释",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">代码已写好，按顺序运行：任务输入 → 隐藏线索 → 最终判断。三格共14行NumPy，客户端无需安装Python。</p><p>隐藏计算只用输入X；任务答案y只在末格用于核对。讲义和动画与Python独立，修改代码不会改图；本课没有训练步骤。</p><div id=\"nnh3PythonControls\"></div><div data-nnh3-code-slot=\"data\"></div><div data-nnh3-code-slot=\"hidden\"></div><div data-nnh3-code-slot=\"output\"></div><div id=\"nnh3Reflection\"></div><section class=\"ml-finish\"><h3>带走讲义和你的回答</h3><p>完成三题后点击“保存这份说明”，再下载TXT交给老师。TXT只含学生信息、题目和已保存回答；Notebook保留完整讲义、公式、配图状态、代码与实际输出。菜单往返保留，刷新清空，请及时下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-nnh3-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-nnh3-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reflection": {
  "question": "第1题 · 沿网络算一次：输入为左松开、右按下，即(x₁,x₂)=(0,1)。用h₁=ReLU(x₁−x₂)、h₂=ReLU(x₂−x₁)、z=4h₁+4h₂−2，依次算两个隐藏分数、隐藏输出、最终分数、Sigmoid概率（可近似）与50%门槛判断。请说明模型概率与这四种输入的判对比例有什么区别。",
  "application": "第2题 · 换了坐标，为什么能分开：请写出四种输入(0,0)、(1,0)、(0,1)、(1,1)各自的隐藏坐标(h₁,h₂)，并解释为什么右图可用h₁+h₂=0.5分开亮与不亮。哪两条原始记录重合了，为什么不影响本任务？隐藏层是否新增了测量信息或直接读取答案y？",
  "reason": "第3题 · 是有隐藏层就行吗：若去掉两个隐藏神经元的ReLU，保留其他参数，请推导h₁+h₂、最终z与四种输入的判断，指出哪些输入会分错。再解释本课“人为构造出规则”与“从数据学习参数”的区别，以及为什么本任务四种输入全对不能证明网络适合所有新任务。"
 },
 "reference": {
  "source": "人为构造XOR网络，未训练；四种0/1规定输入",
  "rows": [
   {
    "id": "00",
    "x1": 0,
    "x2": 0,
    "y": 0
   },
   {
    "id": "10",
    "x1": 1,
    "x2": 0,
    "y": 1
   },
   {
    "id": "01",
    "x1": 0,
    "x2": 1,
    "y": 1
   },
   {
    "id": "11",
    "x1": 1,
    "x2": 1,
    "y": 0
   }
  ],
  "hidden": {
   "weights": [
    [
     1,
     -1
    ],
    [
     -1,
     1
    ]
   ],
   "bias": [
    0,
    0
   ],
   "activation": "ReLU"
  },
  "output": {
   "weights": [
    4,
    4
   ],
   "bias": -2,
   "activation": "Sigmoid",
   "threshold": 0.5
  }
 }
}));
