'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNActivationContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "number": 2,
 "title": "为什么需要激活函数？",
 "series": "神经网络与生成",
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 两层计算，合起来仍是直线",
   "requires": [],
   "task": "核对两种算法对每个x都得到相同结果。",
   "explain": "数组x放入几个输入；h是中间值。两层都只乘权重、加偏置，因此等于6*x+1。这里只计算，没有训练。",
   "code": "import numpy as np\nx = np.array([-2., -.5, 0., 2.])\nh = 2 * x + 1\nprint(\"两层计算：\", 3 * h - 2)\nprint(\"合并直线：\", 6 * x + 1)"
  },
  {
   "id": "relu",
   "chapter": 4,
   "title": "② 中间插入ReLU，比较哪里改变",
   "requires": [
    "data"
   ],
   "task": "先看哪些输入使2x+1小于0，再核对输出。",
   "explain": "np.maximum逐个取两个数中较大的值。中间分数小于0时改为0；第二层仍乘3、减2，所以最终输出可以是负数。",
   "code": "h_relu = np.maximum(0, 2 * x + 1)\nprint(\"经过ReLU的中间值：\", h_relu)\nprint(\"最终输出：\", 3 * h_relu - 2)\nprint(\"原来的直线：\", 6 * x + 1)"
  },
  {
   "id": "combine",
   "chapter": 4,
   "title": "③ 两个简单输出，相加成为V形",
   "requires": [
    "data"
   ],
   "task": "核对输入1、3、5的两项贡献，再试将输入改为其他数。",
   "explain": "两个ReLU分别保留x-3、3-x的正数部分，最后逐项相加；结果等于到3的绝对距离，不是概率。此格只依赖①中的NumPy。",
   "code": "positions = np.array([1., 3., 5.])\nh1 = np.maximum(0, positions - 3)\nh2 = np.maximum(0, 3 - positions)\nprint(\"h1：\", h1, \"；h2：\", h2)\nprint(\"两项之和：\", h1 + h2)\nprint(\"绝对距离：\", np.abs(positions - 3))"
  }
 ],
 "chapters": [
  {
   "short": "多层仍是直线",
   "title": "多算几层，真的就更强吗？",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">第1课在加权求和之后接了Sigmoid。这一课先拿掉中间的激活函数：只靠多做几次乘法与加法，会得到什么？</p><p>用x表示一个数，h表示中间结果，ŷ表示最终输出。先做h=2x+1，再做ŷ=3h−2：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}h&amp;=2x+1\\\\\\hat y&amp;=3h-2\\\\&amp;=3(2x+1)-2\\\\&amp;=6x+3-2\\\\&amp;=6x+1\\end{aligned}\"></div><p>两层可以合并为一层：新权重是6，新偏置是1。它们对<b>每个x</b>都相等，不是碰巧某几个点相同。</p><div class=\"nna2-route\"><span>x</span><span aria-hidden=\"true\">→</span><span>×2，再＋1<br><b>h</b></span><span aria-hidden=\"true\">→</span><span>×3，再−2<br><b>ŷ</b></span><span>等价于</span><span>x ×6，再＋1</span></div><h3>换成任意权重和偏置，结论还成立吗？</h3><div class=\"ml-math\" data-tex=\"\\begin{aligned}h&amp;=w_1x+b_1\\\\\\hat y&amp;=w_2h+b_2\\\\&amp;=w_2(w_1x+b_1)+b_2\\\\&amp;=(w_2w_1)x+(w_2b_1+b_2)\\end{aligned}\"></div><p>合并后的权重为w₂w₁，偏置为w₂b₁+b₂。再接一层同样的计算，还可以继续合并。<b>没有中间非线性变换，多层带偏置的线性层仍可合成一层。</b></p><details class=\"ml-deeper\"><summary>进阶：多个输入、多层时为什么也能合并？</summary><p>严格数学上，带偏置的计算叫“仿射变换”；机器学习通常仍称“线性层”。W是权重矩阵，b是偏置向量，各层尺寸需要匹配。利用分配律：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}h&amp;=W_1x+b_1\\\\\\hat y&amp;=W_2h+b_2\\\\&amp;=(W_2W_1)x+(W_2b_1+b_2)\\end{aligned}\"></div><p>固定参数后，对输入的整体关系仍是仿射关系。本课一维时画成直线；多维时相应为线性/仿射映射，不会仅靠堆叠得到任意弯曲的关系。</p></details>"
  },
  {
   "short": "插入ReLU",
   "title": "加上ReLU，哪里变了？",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">ReLU是一个很容易手算的激活函数：负数变0，正数保留。它接收的是上一段加权求和得到的分数。</p><div class=\"ml-math\" data-tex=\"\\operatorname{ReLU}(z)=\\max(0,z)=\\begin{cases}0,&amp;z&lt;0\\\\z,&amp;z\\ge0\\end{cases}\"></div><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">分数z</th><th scope=\"col\">ReLU输出</th><th scope=\"col\">原因</th></tr></thead><tbody><tr><td>−2</td><td>0</td><td>负数变0</td></tr><tr><td>0</td><td>0</td><td>零仍是零</td></tr><tr><td>3</td><td>3</td><td>正数保留原值</td></tr></tbody></table></div><p>它不是只输出“开/关”：输入3输出3，输入4输出4。这里max表示从0和z中选较大的数。</p><h3>把它插到刚才两层中间</h3><div class=\"ml-math\" data-tex=\"h=\\operatorname{ReLU}(2x+1),\\qquad\\hat y=3h-2\"></div><p>先找中间分数的正负分界：</p><div class=\"ml-math\" data-tex=\"2x+1=0\\quad\\Longrightarrow\\quad x=-\\frac12=-0.5\"></div><p>当x&lt;−0.5，2x+1为负，h=0，最终ŷ=3×0−2=−2；当x≥−0.5，h=2x+1，代入后仍是6x+1：</p><div class=\"ml-math\" data-tex=\"\\hat y=\\begin{cases}-2,&amp;x&lt;-0.5\\\\6x+1,&amp;x\\ge-0.5\\end{cases}\"></div><p>左边斜率0，右边斜率6，整体是一条折线，不能再合并成同一条直线。在转折点两式都得到−2，连接处连续。</p><div id=\"nna2ChainVisual\"></div><p class=\"ml-note\">ReLU输出h≥0，但后面的层还会乘权重、加偏置，所以最终输出ŷ仍可能为负。非线性激活带来表达折线的能力；若输入始终落在同一侧，看到的这一段也可能仍是直线。</p>"
  },
  {
   "short": "三种激活",
   "title": "三种函数，怎样处理同一个分数？",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">激活函数就是一次数学转换。Sigmoid、Tanh和ReLU都能用于神经网络，但输出范围和形状不同。</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\sigma(z)&amp;=\\frac{1}{1+e^{-z}}\\\\\\tanh(z)&amp;=\\frac{e^z-e^{-z}}{e^z+e^{-z}}\\\\\\operatorname{ReLU}(z)&amp;=\\max(0,z)\\end{aligned}\"></div><p>e≈2.71828是自然常数，e<sup>z</sup>是指数运算；Tanh读作“双曲正切”。这些函数名称本身不是可训练参数。分数z来自权重与偏置的计算。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">函数</th><th scope=\"col\">有限分数的数学输出范围</th><th scope=\"col\">怎样处理分数</th></tr></thead><tbody><tr><td>Sigmoid</td><td>0&lt;输出&lt;1</td><td>把分数压进0与1之间</td></tr><tr><td>Tanh</td><td>−1&lt;输出&lt;1</td><td>保留正负，同时限制幅度</td></tr><tr><td>ReLU</td><td>输出≥0</td><td>负数归零，正数不封顶</td></tr></tbody></table></div><h3>用z=−2、0、2核对</h3><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">z</th><th scope=\"col\">Sigmoid（近似）</th><th scope=\"col\">Tanh（近似）</th><th scope=\"col\">ReLU</th></tr></thead><tbody><tr><td>−2</td><td>0.1192</td><td>−0.9640</td><td>0</td></tr><tr><td>0</td><td>0.5</td><td>0</td><td>0</td></tr><tr><td>2</td><td>0.8808</td><td>0.9640</td><td>2</td></tr></tbody></table></div><p>例如Tanh(0)=(1−1)/(1+1)=0。Tanh分子可以为负，分母始终为正，所以能够保留正负方向；ReLU(2)=2，说明它的输出并不限定在0～1。</p><div id=\"nna2FunctionVisual\"></div><p class=\"ml-note\"><b>数值落在0～1，不足以说明它是某个事件的概率。</b>第1课把Sigmoid用于二分类输出，是结合了任务与模型定义；隐藏层的Sigmoid输出通常只是一项中间特征，也不代表整批准确率。</p><p>隐藏层常用ReLU，二分类输出层常用Sigmoid；回归输出也可以直接传递分数。使用什么函数要看任务、所在层和训练表现，没有一种永远最好。导数和反向传播将在后续课程逐步推导。</p>"
  },
  {
   "short": "拼出V形",
   "title": "两个简单输出，怎样拼出一条折线？",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">先让两个简单单元各算一项，再把输出相加。我们想表达的是“x到3有多远”。参数由人指定，尚未训练。</p><div class=\"ml-math\" data-tex=\"h_1=\\operatorname{ReLU}(x-3),\\qquad h_2=\\operatorname{ReLU}(3-x),\\qquad\\hat y=h_1+h_2\"></div><h3>先分别讨论3的两边</h3><p>x&lt;3时，x−3为负，h₁=0；3−x为正，h₂=3−x。x≥3时，h₁=x−3，h₂=0；恰好x=3时两项都是0。</p><div class=\"ml-math\" data-tex=\"\\hat y=\\begin{cases}0+(3-x)=3-x,&amp;x&lt;3\\\\(x-3)+0=x-3,&amp;x\\ge3\\end{cases}=|x-3|\"></div><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">输入x</th><th scope=\"col\">h₁=max(0,x−3)</th><th scope=\"col\">h₂=max(0,3−x)</th><th scope=\"col\">最终相加</th></tr></thead><tbody><tr><td>1</td><td>0</td><td>2</td><td>2</td></tr><tr><td>3</td><td>0</td><td>0</td><td>0</td></tr><tr><td>5</td><td>2</td><td>0</td><td>2</td></tr></tbody></table></div><p>|x−3|表示绝对值，也就是数轴上x到3的距离。3左边往下，3右边往上，形成V形。<b>这里输出的是距离，不是概率。</b></p><div id=\"nna2CombineVisual\"></div><h3>如果去掉这两个ReLU呢？</h3><div class=\"ml-math\" data-tex=\"(x-3)+(3-x)=0\"></div><p>原本一正一负的两项会完全抵消。ReLU分别保留各自的正数部分后再相加，才得到V形。多个单元怎样组成隐藏层、怎样解决XOR，将在第3课继续讲。</p>"
  },
  {
   "short": "代码与作答",
   "title": "三格短Python核对，再独立解释",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">代码已写好，按顺序运行：合并直线 → 插入ReLU → 两项相加。三格共15行，客户端无需安装Python。</p><p>讲义和配图参数固定，下面只显示当前代码实际运行的结果。编辑代码与拖动配图互不改变，不会自动训练。</p><div id=\"nna2PythonControls\"></div><div data-nna2-code-slot=\"data\"></div><div data-nna2-code-slot=\"relu\"></div><div data-nna2-code-slot=\"combine\"></div><div id=\"nna2Reflection\"></div><section class=\"ml-finish\"><h3>带走讲义和你的回答</h3><p>完成三题后点击“保存这份说明”，再下载TXT交给老师。TXT仅包含学生信息、题目与已保存回答；Notebook保留正文、公式、配图状态、代码和实际输出。菜单往返保留，刷新清空，请及时下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-nna2-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-nna2-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reflection": {
  "question": "第1题 · 两层能否合成一层：h=−2x+3，ŷ=0.5h+1，中间不接激活函数。请逐步代入，求合并后的权重、偏置，并用x=2核对两种算法。为什么增加这种层数仍不保证表达出弯曲关系？",
  "application": "第2题 · 激活后的数一定是概率吗：请分别算ReLU在z=−2、0、2时的输出。再用h=ReLU(2x+1)、ŷ=3h−2，求x=−1时的h与ŷ。为什么ReLU输出非负，最终ŷ仍可能为负？一个隐藏层的Sigmoid输出即使在0～1之间，就一定代表“需要浇水”的概率或分类准确率吗？请说明。",
  "reason": "第3题 · V形怎样产生：h₁=ReLU(x−3)、h₂=ReLU(3−x)，请算x=2、3、4时两项输出与总和，再说明3的左右各是哪一项起作用。若去掉两个ReLU直接相加，会得到什么？这个差别怎样说明激活函数的作用，是否说明网络已经经过训练或一定会学得更好？"
 },
 "reference": {
  "source": "人为指定参数，展示表达形式，未训练",
  "chain": {
   "w1": 2,
   "b1": 1,
   "w2": 3,
   "b2": -2,
   "kink": -0.5
  },
  "combination": {
   "center": 3
  },
  "activationNames": [
   "Sigmoid",
   "Tanh",
   "ReLU"
  ]
 }
}));
