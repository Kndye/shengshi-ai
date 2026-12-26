'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNNeuronContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "number": 1,
 "title": "一个神经元怎样作判断？",
 "series": "神经网络与生成",
 "outline": [
  [
   "从一个神经元开始",
   [
    "一个神经元怎样作判断？",
    "为什么需要激活函数？",
    "隐藏层到底做了什么？",
    "一条数据怎样穿过整个网络？",
    "网络怎样知道自己错了？"
   ]
  ],
  [
   "看懂网络怎样学习",
   [
    "误差怎样传回每条连接？",
    "看一条就更新，还是看一批再更新？",
    "网络为什么有时学不动？",
    "训练得更久，就一定更好吗？"
   ]
  ],
  [
   "从数字走向图片",
   [
    "卷积怎样从图片中找线索？",
    "卷积网络怎样逐层认识图案？",
    "训练一个小型图片识别器"
   ]
  ],
  [
   "从图片走向序列和语言",
   [
    "循环网络怎样记住前面的消息？",
    "为什么有些记忆留不住？",
    "文字怎样变成向量？",
    "注意力与Transformer怎样联系上下文？",
    "语言模型怎样接着写？"
   ]
  ],
  [
   "从识别走向生成",
   [
    "自编码器怎样压缩与还原？",
    "两个网络怎样对抗学习？",
    "扩散模型怎样从噪声生成？"
   ]
  ]
 ],
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 写入读数与人为指定参数",
   "requires": [],
   "task": "先保持默认值运行。分清哪些数是输入，哪些数是参数。",
   "explain": "x是两个输入读数，w是对应的两个权重，b是偏置；array把两个数放进一个数组。这里没有训练步骤。",
   "code": "import numpy as np\nx = np.array([6., 4.])\nw = np.array([.5, .25])\nb = -3.\nprint(\"输入：\", x, \"；权重：\", w, \"；偏置：\", b)"
  },
  {
   "id": "forward",
   "chapter": 4,
   "title": "② 算分数、概率和判断",
   "requires": [
    "data"
   ],
   "task": "核对3、1、1和约73.1%分别来自哪里。",
   "explain": "x*w逐项相乘，sum相加。np.exp计算指数；p>=.5按50%门槛作判断，达到门槛也判需要。",
   "code": "parts = x * w\nz = parts.sum() + b\np = 1 / (1 + np.exp(-z))\nprint(\"两项贡献：\", parts, \"；分数：\", z)\nprint(\"需要浇水的模型概率：\", f\"{p:.1%}\")\nprint(\"判断：\", \"需要浇水\" if p >= .5 else \"暂不浇水\")"
  },
  {
   "id": "compare",
   "chapter": 4,
   "title": "③ 只改干燥读数，再算一次",
   "requires": [
    "data"
   ],
   "task": "先猜概率会上升还是下降，再运行；也可以将2改为其他0～10读数。",
   "explain": "只改变新输入的干燥读数，权重和偏置沿用①。这里直接写点积x₁w₁+x₂w₂。没有修改原始x，也没有重新学习参数。",
   "code": "new_x = np.array([2., 4.])\nnew_z = new_x @ w + b\nnew_p = 1 / (1 + np.exp(-new_z))\nprint(\"新输入 / 分数：\", new_x, new_z)\nprint(\"模型概率 / 判断：\", f\"{new_p:.1%}\", \"需要浇水\" if new_p >= .5 else \"暂不浇水\")"
  }
 ],
 "chapters": [
  {
   "short": "读懂神经元",
   "title": "两个读数，怎样变成一个判断？",
   "duration": "6分钟",
   "html": "<p class=\"ml-lead\">校园温室需要浇水吗？先把土壤和天气描述成两个数，再让一个神经元给出判断。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">输入</th><th scope=\"col\">读数的含义</th><th scope=\"col\">本次读数</th></tr></thead><tbody><tr><td>干燥程度 x₁</td><td>0～10分，越大越干</td><td>6</td></tr><tr><td>炎热程度 x₂</td><td>0～10分，越大越热</td><td>4</td></tr></tbody></table></div><p>这两个数是课堂模拟的评分，不是含水率或摄氏温度。输出p表示模型估计“需要浇水”的概率。</p><p class=\"ml-note\"><b>先说明参数来源：</b>本课权重0.5、0.25和偏置−3由人指定，用来读懂计算。还没有用数据训练，也不是现实浇水标准。</p><h3>把神经元看成一条计算路线</h3><div class=\"nnn1-route\" aria-label=\"神经元计算路线\"><span tabindex=\"0\" title=\"x₁、x₂是这次测到的输入。\">输入读数<br><b>x₁、x₂</b></span><span aria-hidden=\"true\">→</span><span tabindex=\"0\" title=\"每个输入乘各自权重，再相加并加偏置。\">乘权重、相加<br><b>再加偏置</b></span><span aria-hidden=\"true\">→</span><span tabindex=\"0\" title=\"本课使用Sigmoid，将分数转换到0和1之间。\">激活函数<br><b>Sigmoid</b></span><span aria-hidden=\"true\">→</span><span tabindex=\"0\" title=\"模型估计概率达到50%时，本课判为需要浇水。\">模型概率<br><b>再按门槛判断</b></span></div><p>人工神经元是一个数学计算单元，借用了生物神经元的名字。本课先研究这一个单元；多个单元连接起来的计算留到后面。</p><p>与旧知识的联系：<b>加权求和＋Sigmoid的二分类输出，与逻辑回归的计算形式相同。</b>单个神经元还可以采用其他激活函数，不是所有神经元都输出概率。</p>"
  },
  {
   "short": "权重与偏置",
   "title": "权重和偏置，分别做什么？",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">每个输入乘自己的权重，再把各项与偏置相加，得到一个判断分数z。</p><div class=\"ml-math\" data-tex=\"z=w_1x_1+w_2x_2+b\"></div><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">符号</th><th scope=\"col\">本课数值</th><th scope=\"col\">它做什么</th></tr></thead><tbody><tr><td>x₁、x₂</td><td>6、4</td><td>这次输入的两个读数</td></tr><tr><td>w₁、w₂</td><td>0.5、0.25</td><td>控制各输入对分数的贡献</td></tr><tr><td>b</td><td>−3</td><td>不乘输入，整体调整分数</td></tr><tr><td>z</td><td>待计算</td><td>加权求和得到的分数</td></tr></tbody></table></div><h3>先逐项乘，再相加</h3><div class=\"ml-math\" data-tex=\"\\begin{aligned}w_1x_1&amp;=0.5\\times6=3\\\\w_2x_2&amp;=0.25\\times4=1\\\\z&amp;=3+1+(-3)=1\\end{aligned}\"></div><p>干燥读数贡献3，炎热读数贡献1，偏置再减3。<b>z=1是分数，不能直接当作100%的概率。</b></p><h3>权重怎样影响变化？</h3><p>固定其他数，干燥读数增加Δx₁，前后两式相减：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}z_{\\text{新}}-z_{\\text{旧}}&amp;=w_1(x_1+\\Delta x_1)+w_2x_2+b\\\\&amp;\\quad-(w_1x_1+w_2x_2+b)\\\\&amp;=w_1\\Delta x_1\\end{aligned}\"></div><p>本例干燥读数增加1，分数增加0.5；若权重为0，这个输入不影响分数；若权重为负，输入变大反而让分数降低。权重影响方向和幅度。跨不同单位比较权重大小，不能直接当成“重要性排名”。</p><h3>偏置怎样调整门槛？</h3><p>下一节会说明，50%概率对应z=0。因此需要浇水的条件可以一步步移项：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}p\\ge0.5&amp;\\Longleftrightarrow z\\ge0\\\\&amp;\\Longleftrightarrow 0.5x_1+0.25x_2-3\\ge0\\\\&amp;\\Longleftrightarrow 0.5x_1+0.25x_2\\ge3\\end{aligned}\"></div><p>若b改成−4，右边门槛变成4，更不容易判需要；这是改变模型参数。这里只固定使用50%概率门槛，后面课程再讨论改变决策门槛。</p><p class=\"ml-terms\"><b>参数一共3个：</b>w₁、w₂、b。输入x₁、x₂是数据；z、p是算出来的结果，不计入可训练参数。“可训练”指以后能从数据调整，本课尚未训练。</p>"
  },
  {
   "short": "分数变概率",
   "title": "分数怎样变成概率？",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">分数可以小于0，也可以大于1。激活函数接在加权求和之后；本课用Sigmoid得到0～1之间的模型概率。</p><div class=\"ml-math\" data-tex=\"p=\\sigma(z)=\\frac{1}{1+e^{-z}}\"></div><p>σ读作“西格玛”，是函数名称；e≈2.71828是自然常数，e<sup>−z</sup>表示指数运算。它不是再增加一个可训练参数。</p><h3>将z=1完整代进去</h3><div class=\"ml-math\" data-tex=\"\\begin{aligned}p&amp;=\\frac{1}{1+e^{-1}}\\\\&amp;\\approx\\frac{1}{1+0.3679}\\\\&amp;\\approx0.731059\\approx73.1\\%\\end{aligned}\"></div><p>为什么结果在0和1之间？对任何有限分数，e<sup>−z</sup>&gt;0，所以分母大于1，分子为1，得到0&lt;p&lt;1。分数越大，e<sup>−z</sup>越小，分母越小，p越大。</p><h3>为什么50%恰好对应z=0？</h3><div class=\"ml-math\" data-tex=\"\\begin{aligned}p=\\tfrac12&amp;\\Longleftrightarrow\\frac{1}{1+e^{-z}}=\\frac12\\\\&amp;\\Longleftrightarrow e^{-z}=1\\\\&amp;\\Longleftrightarrow z=0\\end{aligned}\"></div><p>Sigmoid单调递增，所以p≥0.5等价于z≥0。这里约定达到50%也判为“需要浇水”。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">量</th><th scope=\"col\">本次结果</th><th scope=\"col\">含义</th></tr></thead><tbody><tr><td>判断分数z</td><td>1</td><td>加权求和的结果</td></tr><tr><td>模型概率p</td><td>约73.1%</td><td>Sigmoid给出的概率估计</td></tr><tr><td>预测类别</td><td>需要浇水</td><td>按50%门槛作出的选择</td></tr></tbody></table></div><p class=\"ml-note\"><b>概率不等于准确率。</b>73.1%描述这一条输入的模型估计；准确率需要拿一批预测与真实答案比较。本课参数是人为指定的，尚未检查概率估计是否可靠。</p>"
  },
  {
   "short": "逐步看计算",
   "title": "看一条数据走完计算过程",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">先按“下一步”，观察读数、乘法、求和、概率和判断依次出现。每一步都对应前面的算式。</p><div id=\"nnn1Visual\"></div><p>图上的连接标出w₁、w₂；偏置单独进入求和位置。<b>这里只算一次前向传播，没有误差反传，也没有自动更新参数。</b>手动调参数是观察计算关系，学习怎样更新参数将在后续课程展开。</p>"
  },
  {
   "short": "代码与作答",
   "title": "用三格短Python核对，再独立解释",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">代码已经写好，按顺序运行三格。先核对默认计算，再只改一个输入。客户端无需安装Python。</p><p>上面的讲义与动画使用各自标明的参数；下面只显示当前代码的实际输出。编辑代码不会改动画，拖动动画滑块也不会改代码。</p><div id=\"nnn1PythonControls\"></div><div data-nnn1-code-slot=\"data\"></div><div data-nnn1-code-slot=\"forward\"></div><div data-nnn1-code-slot=\"compare\"></div><div id=\"nnn1Reflection\"></div><section class=\"ml-finish\"><h3>带走讲义和你的回答</h3><p>完成三题后点击“保存这份说明”，再下载TXT交给老师。TXT只包含题目、学生信息和已保存回答；完整讲义、公式、动画参数、代码与实际输出在Notebook里。菜单往返保留，刷新清空，请及时下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-nnn1-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-nnn1-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reflection": {
  "question": "第1题 · 换一条数据，自己算：权重w₁=0.5、w₂=0.25，偏置b=−3，输入改为干燥程度2、炎热程度4。请写出两项贡献、分数z、Sigmoid概率（可用计算器近似）和50%门槛下的判断。解释分数、概率和类别为什么是三种不同的量。",
  "application": "第2题 · 改参数改了什么：回到输入(6,4)、权重(0.5,0.25)，把偏置从−3改为−4。请比较新旧分数、概率与预测类别（达到50%也判需要），并说明加权结果的分界门槛怎样变化。这个神经元有几个可训练参数，为什么输入读数不算参数？",
  "reason": "第3题 · 算对了就算学会了吗：有人说“神经元算出73.1%，说明它有73.1%的准确率，而且已经学会浇水”。请指出问题，并说明本课参数从哪里来。若真想让它从数据学习，还需要哪些带真实答案的记录，以及怎样检查它对未参与训练的新记录是否有效？"
 },
 "reference": {
  "source": "课堂手算，人为指定参数，未训练",
  "defaults": {
   "x1": 6,
   "x2": 4,
   "w1": 0.5,
   "w2": 0.25,
   "b": -3
  },
  "threshold": 0.5,
  "parameters": 3
 }
}));
