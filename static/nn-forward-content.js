'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNForwardContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "number": 4,
 "title": "一条数据怎样穿过整个网络？",
 "series": "神经网络与生成",
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 放入输入和两层参数",
   "requires": [],
   "task": "找到两个输入、两层权重、两层偏置；先保持默认数值。",
   "explain": "一个样本竖着放成2×1列向量。W1每行对应一个隐藏神经元；b1也是列向量，避免相加时意外扩成3×3。双层方括号让W2保持1×3。",
   "code": "import numpy as np\nx = np.array([[6.], [4.]])\nW1 = np.array([[.5, .25], [-.5, .5], [.25, -.5]])\nb1 = np.array([[-3.], [2.], [0.]])\nW2 = np.array([[1., 1., -1.]])\nb2 = np.array([[-1.]])"
  },
  {
   "id": "hidden",
   "chapter": 4,
   "title": "② 按行计算隐藏层，再过ReLU",
   "requires": [
    "data"
   ],
   "task": "核对分数(1,1,−0.5)、输出(1,1,0)和各自尺寸。",
   "explain": "@执行矩阵乘法；np.maximum逐项将负数改成0；.shape返回“行数、列数”。ravel只是把打印的列向量摊平，h本身仍保持3×1。",
   "code": "z1 = W1 @ x + b1\nh = np.maximum(0, z1)\nprint(\"尺寸 W1 / x / b1 / h：\", W1.shape, x.shape, b1.shape, h.shape)\nprint(\"隐藏分数 / ReLU输出：\", z1.ravel(), h.ravel())"
  },
  {
   "id": "output",
   "chapter": 4,
   "title": "③ 算最终预测，再数参数",
   "requires": [
    "hidden"
   ],
   "task": "核对最终分数、概率、判断与13个参数；试将①输入改为(2,4)后顺序重跑。",
   "explain": "输出分数s的形状是1×1，item取出其中一个数；.size数元素个数。只统计W1、b1、W2、b2，零偏置也计入，输入和中间值不计入。",
   "code": "s = W2 @ h + b2\np = 1 / (1 + np.exp(-s.item()))\nprint(\"输出分数尺寸 / 值：\", s.shape, s.item())\nprint(\"模型概率 / 判断：\", f\"{p:.1%}\", \"需要浇水\" if p >= .5 else \"暂不浇水\")\nprint(\"参数总数：\", W1.size + b1.size + W2.size + b2.size)"
  }
 ],
 "chapters": [
  {
   "short": "读懂完整网络",
   "title": "先读懂一张完整网络图",
   "duration": "6分钟",
   "html": "<p class=\"ml-lead\">前3课分别认识了神经元、激活函数与隐藏层。这一课把它们串起来：一个样本怎样从输入走到最终预测？</p><p>继续用温室案例：干燥程度x₁=6、炎热程度x₂=4，都是0～10的课堂模拟评分，不是含水率或摄氏温度。</p><div class=\"nnf4-route\" aria-label=\"网络结构\"><span><b>2个输入</b><small>干燥6、炎热4</small></span><i aria-hidden=\"true\">→</i><span><b>3个隐藏神经元</b><small>分别求和，再经过ReLU</small></span><i aria-hidden=\"true\">→</i><span><b>1个输出神经元</b><small>求和，再经过Sigmoid</small></span></div><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">图中内容</th><th scope=\"col\">它表示什么</th></tr></thead><tbody><tr><td>输入节点x₁、x₂</td><td>本次测到的两个读数；输入节点不做加权求和。</td></tr><tr><td>层与层之间的连接线</td><td>每条线有一个权重，决定输入怎样参与后层计算。</td></tr><tr><td>每个隐藏、输出神经元旁的偏置</td><td>该神经元有自己的一个偏置，求和后加进去。</td></tr><tr><td>神经元里的分数与输出</td><td>本次算出来的结果，随输入和参数改变。</td></tr></tbody></table></div><p class=\"ml-note\"><b>本课参数仍由人指定，展示前向计算，没有训练。</b>隐藏层的三个数是内部表示，不强行给每个神经元起一个现实概念名称。模型给出的概率也尚未经过真实性能检查。</p>"
  },
  {
   "short": "逐个算隐藏层",
   "title": "同一份输入，怎样得到三个隐藏输出？",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">每个隐藏神经元都读取两个输入，但使用自己的一组权重和偏置。先加权求和，再逐个经过ReLU。</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}z_1&amp;=0.5x_1+0.25x_2-3\\\\z_2&amp;=-0.5x_1+0.5x_2+2\\\\z_3&amp;=0.25x_1-0.5x_2+0\\end{aligned}\"></div><p>这里z₁、z₂、z₃分别是三个隐藏神经元的分数；hᵢ=max(0,zᵢ)是它们经过激活后的输出。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">隐藏神经元</th><th scope=\"col\">代入x₁=6、x₂=4</th><th scope=\"col\">分数zᵢ</th><th scope=\"col\">ReLU输出hᵢ</th></tr></thead><tbody><tr><td>第1个</td><td>0.5×6＋0.25×4−3</td><td>1</td><td>1</td></tr><tr><td>第2个</td><td>−0.5×6＋0.5×4＋2</td><td>1</td><td>1</td></tr><tr><td>第3个</td><td>0.25×6−0.5×4＋0</td><td>−0.5</td><td>0</td></tr></tbody></table></div><p>例如第3个神经元，先得1.5−2+0=−0.5，再经ReLU变成0。它的权重与偏置并没有因此被删除，仍在网络里。</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}z&amp;=\\begin{bmatrix}1\\\\1\\\\-0.5\\end{bmatrix},\\qquad h=\\operatorname{ReLU}(z)=\\begin{bmatrix}1\\\\1\\\\0\\end{bmatrix}\\end{aligned}\"></div><p>同一层的三个计算都来自同一份原始输入；第1个隐藏神经元的输出，不是第2个隐藏神经元的输入。接到下一层的是整个隐藏输出h。</p>"
  },
  {
   "short": "走完前向计算",
   "title": "上一层的输出，就是下一层的输入",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">输出神经元收到h₁、h₂、h₃三个数。这次把它的加权分数叫s，避免与三个隐藏分数混在一起。</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}s&amp;=1h_1+1h_2-1h_3-1\\\\&amp;=1\\times1+1\\times1-1\\times0-1\\\\&amp;=1\\\\p&amp;=\\frac{1}{1+e^{-s}}=\\frac{1}{1+e^{-1}}\\approx73.1\\%\\end{aligned}\"></div><p>采用固定50%门槛，p≥0.5判“需要浇水”，否则判“暂不浇水”。73.1%是本条输入的模型概率估计，不是准确率；没有真实答案，不能核对这条预测是否正确。</p><div id=\"nnf4ForwardVisual\"></div><p>这条从输入走到预测的计算，叫<b>前向传播</b>。图中所有权重和偏置保持固定；播放展示计算顺序，不会自动训练或改进参数。</p>"
  },
  {
   "short": "矩阵与参数",
   "title": "矩阵怎样简写计算，参数怎样数？",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">矩阵没有增加新算法，只是把刚才三条隐藏层算式放在一起。统一采用“一个样本竖着写”的列向量约定。</p><div class=\"nnf4-matrix-symbols\"><div class=\"ml-math\" data-tex=\"x=\\begin{bmatrix}6\\\\4\\end{bmatrix}\"></div><div class=\"ml-math\" data-tex=\"W^{(1)}=\\begin{bmatrix}0.5&amp;0.25\\\\-0.5&amp;0.5\\\\0.25&amp;-0.5\\end{bmatrix}\"></div><div class=\"ml-math\" data-tex=\"b^{(1)}=\\begin{bmatrix}-3\\\\2\\\\0\\end{bmatrix}\"></div></div><div class=\"ml-math\" data-tex=\"z^{(1)}=W^{(1)}x+b^{(1)},\\qquad h=\\operatorname{ReLU}(z^{(1)})\"></div><p>上标(1)表示第1个计算层，不是乘方。W⁽¹⁾每行对应一个隐藏神经元，每列对应一个输入；取一行与输入对应相乘再相加，加上该行偏置，就得到该神经元分数。ReLU逐项处理分数。</p><div id=\"nnf4MatrixVisual\"></div><h3>下一层也用相同的写法</h3><div class=\"nnf4-matrix-symbols\"><div class=\"ml-math\" data-tex=\"W^{(2)}=\\begin{bmatrix}1&amp;1&amp;-1\\end{bmatrix}\"></div><div class=\"ml-math\" data-tex=\"b^{(2)}=\\begin{bmatrix}-1\\end{bmatrix}\"></div><div class=\"ml-math\" data-tex=\"s=W^{(2)}h+b^{(2)}\"></div></div><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">计算</th><th scope=\"col\">尺寸关系</th><th scope=\"col\">结果</th></tr></thead><tbody><tr><td>隐藏层分数</td><td>(3×2)(2×1)＋(3×1)</td><td>3×1</td></tr><tr><td>ReLU逐项处理</td><td>3×1 → 3×1</td><td>仍是3个数</td></tr><tr><td>输出层分数</td><td>(1×3)(3×1)＋(1×1)</td><td>1×1</td></tr></tbody></table></div><p>矩阵乘法要求：前一个矩阵的列数等于后一个矩阵的行数。结果保留前者行数、后者列数。次序不能随意交换：本课xW⁽¹⁾的内侧尺寸1与3不匹配。</p><h3>每条连接数一次，每个偏置数一次</h3><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">位置</th><th scope=\"col\">权重</th><th scope=\"col\">偏置</th><th scope=\"col\">本层合计</th></tr></thead><tbody><tr><td>隐藏层</td><td>2×3＝6</td><td>3</td><td>9</td></tr><tr><td>输出层</td><td>3×1＝3</td><td>1</td><td>4</td></tr><tr><td>整个网络</td><td>9</td><td>4</td><td>13</td></tr></tbody></table></div><p>一个全连接神经元接收m个输入，就有m个权重与1个偏置。若这一层有n个这样的神经元：</p><div class=\"ml-math\" data-tex=\"\\text{全连接层参数量}=mn+n=(m+1)n\"></div><p>因此本网络参数总数为(2+1)×3+(3+1)×1=13。<b>第三个隐藏神经元的偏置值为0，仍占一个可训练参数位置。</b>输入x、隐藏分数z、激活结果h和预测p都不是参数；标准ReLU、Sigmoid本身也不增加参数。这里针对各连接和偏置都可训练的普通全连接层，本课只是暂时人为指定它们的数值。</p><p>代码中.shape查看尺寸，.size统计元素数量。数参数时只加W1、b1、W2、b2的.size；同一组参数处理更多样本，不会因此变成更多参数。</p>"
  },
  {
   "short": "代码与作答",
   "title": "用短Python核对，再独立解释",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">三格共15行NumPy：放入输入和参数 → 隐藏层计算 → 最终预测与参数计数。代码已写好，可直接运行。</p><p>@是矩阵乘法，np.maximum逐项执行ReLU；.shape看行列尺寸，.size数元素。客户端无需安装Python。代码输出以实际执行为准，图中输入和Python代码互相独立。</p><div id=\"nnf4PythonControls\"></div><div data-nnf4-code-slot=\"data\"></div><div data-nnf4-code-slot=\"hidden\"></div><div data-nnf4-code-slot=\"output\"></div><div id=\"nnf4Reflection\"></div><section class=\"ml-finish\"><h3>带走讲义和你的回答</h3><p>完成三题后点击“保存这份说明”，再下载TXT交给老师。TXT只含学生信息、题目与已保存回答；Notebook保留完整讲义、公式、配图状态、代码与实际输出。菜单往返保留，刷新清空，请及时下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-nnf4-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-nnf4-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reflection": {
  "question": "第1题 · 换输入，逐层计算：沿用本课全部参数，将输入改为干燥程度2、炎热程度4。请依次算三个隐藏分数、ReLU后的三个输出、输出层分数s、Sigmoid概率（可近似）和50%门槛判断。哪三个数成为输出神经元的输入？这些计算是否自动改变权重或证明预测正确？",
  "application": "第2题 · 尺寸为什么这样安排：本课一个输入样本是2×1，W⁽¹⁾是3×2，b⁽¹⁾是3×1。请解释W⁽¹⁾每行、每列的含义，并写出隐藏输出h及W⁽²⁾的尺寸，说明为什么W⁽¹⁾x可乘，而xW⁽¹⁾不匹配。ReLU是否改变矩阵的行列尺寸？",
  "reason": "第3题 · 哪些数才是参数：若仍是2个输入、1个输出，把隐藏层改为4个普通全连接神经元，每个计算神经元都有可训练偏置，请分别数两层权重、偏置和参数总数。值为0的偏置、输出为0的神经元，其参数还算吗？如果一次处理更多样本，或增加隐藏神经元，是否就意味着参数随样本增加、模型一定更准确？请说明。"
 },
 "reference": {
  "source": "人为指定2→3→1全连接网络，未训练",
  "input": [
   6,
   4
  ],
  "W1": [
   [
    0.5,
    0.25
   ],
   [
    -0.5,
    0.5
   ],
   [
    0.25,
    -0.5
   ]
  ],
  "b1": [
   -3,
   2,
   0
  ],
  "W2": [
   [
    1,
    1,
    -1
   ]
  ],
  "b2": [
   -1
  ],
  "threshold": 0.5,
  "convention": "单样本列向量，权重每行对应目标层一个神经元",
  "parameters": 13
 }
}));
