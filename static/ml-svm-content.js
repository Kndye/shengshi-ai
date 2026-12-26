'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.MLSVMContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 放入同一份训练与验证数据",
   "requires": [],
   "task": "运行，核对11条训练和12条验证。",
   "explain": "每行依次是甜度、硬度、类别；X取前两列，y取最后一列。11号是孤立橙子；前10条是正文的干净示例。工具数组用0/1，公式中的±1另用2*y−1转换。验证不参与fit。",
   "code": "import numpy as np\nfrom sklearn.svm import SVC\ntrain = np.array([[3,3,0],[3,7,0],[1,2,0],[1.6,5,0],[1,8,0],[7,5,1],[8,2,1],[8.5,7,1],[9,4,1],[9,9,1],[2.5,5,1]])\nvalid = np.array([[1.5,3,0],[2,6,0],[2.5,8,0],[3.2,4,0],[3.5,6,0],[2,1.5,0],[6.5,4,1],[7.2,6,1],[8,8,1],[9.2,3,1],[7.5,1.5,1],[6.8,8.5,1]])\nX, y = train[:, :2], train[:, 2].astype(int)\nX_valid, y_valid = valid[:, :2], valid[:, 2].astype(int)\nprint(\"训练 / 验证条数：\", len(y), len(y_valid))"
  },
  {
   "id": "train",
   "chapter": 4,
   "title": "② 训练边界，核对间隔与11号损失",
   "requires": [
    "data"
   ],
   "task": "运行。把C从0.2改为0.05，只重跑本格，看间隔与11号损失怎样变化。",
   "explain": "SVC是分类工具，fit训练，coef_[0]是w，intercept_[0]是b。decision_function给分数f，2*y−1把0/1变成−1/+1；maximum逐条取铰链损失。support_从0编号，加1对应原表。norm求向量长度；round只将显示取六位小数，实际变量保留精度。",
   "code": "C = 0.2\nmodel = SVC(kernel=\"linear\", C=C, tol=1e-8).fit(X, y)\nw, b = model.coef_[0], model.intercept_[0]\nf = model.decision_function(X)\nhinge = np.maximum(0, 1 - (2 * y - 1) * f)\nprint(\"w / b：\", np.round(w, 6), round(b, 6))\nprint(\"间隔宽度：\", round(2 / np.linalg.norm(w), 6))\nprint(\"支持向量编号：\", model.support_ + 1)\nprint(\"11号 分数 / 铰链损失：\", round(f[10], 6), round(hinge[10], 6))"
  },
  {
   "id": "compare",
   "chapter": 4,
   "title": "③ 固定数据，比较C",
   "requires": [
    "data"
   ],
   "task": "运行，对比四个C。比较同一份验证，不把目标函数总值当选模型的成绩。",
   "explain": "每个candidate只用训练数据fit，用predict输出验证类别，再与真实标签逐条比较；sum数正确条数。candidate与②的model是不同变量，比较不会覆盖所选模型。",
   "code": "for c in [0.05, 0.2, 1, 5]:\n    candidate = SVC(kernel=\"linear\", C=c, tol=1e-8).fit(X, y)\n    width = 2 / np.linalg.norm(candidate.coef_[0])\n    correct = int((candidate.predict(X_valid) == y_valid).sum())\n    print(\"C / 间隔宽 / 验证正确：\", c, round(width, 3), correct, \"/\", len(y_valid))"
  },
  {
   "id": "kernel",
   "chapter": 4,
   "title": "④ 同一圆环数据，比较直线与RBF",
   "requires": [
    "data"
   ],
   "task": "运行，对比同一24条训练、16条验证。可把gamma=0.3改成1，只重跑本格。",
   "explain": "两组数组与第四节完整数据表相同，表格显示六位小数，代码保留完整精度。kernel切换线性或RBF；gamma控制相似度随距离下降多快。ring_model不覆盖②模型；输出是真实预测，没有另画三幅图的长代码。",
   "code": "ring = np.array([[6.286296596948756,5,0],[6.094674666823421,5.782391598088033,0],[5.65368092075592,5.854934029770193,0],[4.9183848681147895,6.08330194493163,0],[4.289795718533061,6.151708102749325,0],[3.9760153187818936,5.758283210668374,0],[3.9799190966318503,4.874224400156561,0],[3.958785128467153,4.465940874831292,0],[4.243688553857268,3.845855331331277,0],[5.14748827433689,3.8257695591604617,0],[5.4117005758313335,4.061985066632526,0],[6.106145166185955,4.392897248300587,0],[8.335767986390925,6.298392730654989,1],[7.445375524139193,7.347083083041955,1],[6.086615200911292,8.034471669484562,1],[3.6807292918615673,8.194369438163738,1],[2.7202992262564654,7.737442879930433,1],[1.8179263527820004,5.882108006170885,1],[1.9512539772295767,3.8375492109570053,1],[2.2032735614489347,2.840763656645209,1],[4.325392911111454,1.562759644994867,1],[5.954819692405751,1.9036374205146305,1],[7.066976067025189,2.378509211594143,1],[8.539536341120384,4.493108575964538,1]])\nring_valid = np.array([[6.2507561195828645,5.300279977101315,0],[5.588693825020738,6.2099127321117695,0],[4.885665635427446,6.070111486947598,0],[4.033689462359262,5.496435371916386,0],[3.694010628465309,4.646144892942265,0],[4.215171839981076,3.996215753165954,0],[5.3604335676569725,4.037465743862368,0],[5.96616509563602,4.339793543009636,0],[7.6489053588412,7.407586372687522,1],[5.59876953453994,8.336185770796881,1],[3.3256017000626725,7.7541135127156435,1],[1.5452025705967096,5.094053339201846,1],[1.9396358134551654,3.1765965382279036,1],[4.455341542131597,1.7431526908461845,1],[7.1778141642813935,2.570335493496995,1],[8.390733451922813,4.006568061432341,1]])\nfor kernel in [\"linear\", \"rbf\"]:\n    ring_model = SVC(kernel=kernel, C=1, gamma=0.3, tol=1e-8).fit(ring[:, :2], ring[:, 2])\n    correct = int((ring_model.predict(ring_valid[:, :2]) == ring_valid[:, 2]).sum())\n    print(\"核函数 / 验证正确：\", kernel, correct, \"/\", len(ring_valid))"
  }
 ],
 "chapters": [
  {
   "title": "都能分开，为什么还要找更宽的间隔？",
   "short": "分界与间隔",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">支持向量机（SVM）不只想把训练样本分对，还想让分界与两边最近样本尽量保持距离。这个距离要两边一起看。</p><p>先只看10条干净训练记录：苹果最靠右在甜度3，橙子最靠左在甜度7。竖线甜度4、5、6都能分开，但离两边最近样本的距离不同：</p><p class=\"mls15-table-hint\" id=\"mls15MarginTableHint\">点击表格任意一行，展开对应配图；也可以直接展开下方配图，查看后可收起。</p><div class=\"ml-table-scroll\"><table class=\"ml-table mls15-margin-table\" id=\"mls15MarginTable\" aria-describedby=\"mls15MarginTableHint\"><thead><tr><th scope=\"col\">分界甜度</th><th scope=\"col\">最近苹果距离</th><th scope=\"col\">最近橙子距离</th><th scope=\"col\">对称通道总宽</th></tr></thead><tbody><tr data-mls15-margin-row=\"4\"><td><button type=\"button\" class=\"mls15-margin-choice\" data-mls15-margin-choice=\"4\" aria-label=\"查看分界甜度4的配图\" aria-controls=\"mls15MarginTableFigure\" aria-expanded=\"false\" aria-pressed=\"false\">4</button></td><td>1</td><td>3</td><td>2</td></tr><tr data-mls15-margin-row=\"5\"><td><button type=\"button\" class=\"mls15-margin-choice\" data-mls15-margin-choice=\"5\" aria-label=\"查看分界甜度5的配图\" aria-controls=\"mls15MarginTableFigure\" aria-expanded=\"false\" aria-pressed=\"false\">5</button></td><td>2</td><td>2</td><td>4</td></tr><tr data-mls15-margin-row=\"6\"><td><button type=\"button\" class=\"mls15-margin-choice\" data-mls15-margin-choice=\"6\" aria-label=\"查看分界甜度6的配图\" aria-controls=\"mls15MarginTableFigure\" aria-expanded=\"false\" aria-pressed=\"false\">6</button></td><td>3</td><td>1</td><td>2</td></tr></tbody></table></div><details class=\"ml-deeper mls15-table-figure\" id=\"mls15MarginTableFigure\"><summary>查看表格配图：两边距离怎样决定通道宽度</summary><div id=\"mls15MarginTableDiagram\" data-mls15-table-figure-slot></div></details><p>通道以分界为中线，两边同宽，内部不含样本，边缘可贴住最近样本，所以由较近的一边决定。竖线甜度5时两边各2，总宽4；偏向一边就会挤窄另一边。这解释了“最大间隔”想做什么，但不保证遇到新数据一定更准。</p><details class=\"ml-deeper\" id=\"mls15TrainRecords\"><summary>查看完整11条训练记录</summary><p>前10条是本节的干净示例；第三节再加入11号橙子。均为课堂模拟；特征一为甜度，特征二为硬度，均在0～10；苹果0、橙子1。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>甜度x₁</th><th>硬度x₂</th><th>真实类别</th></tr></thead><tbody><tr><td>1</td><td>3</td><td>3</td><td>0 · 苹果</td></tr><tr><td>2</td><td>3</td><td>7</td><td>0 · 苹果</td></tr><tr><td>3</td><td>1</td><td>2</td><td>0 · 苹果</td></tr><tr><td>4</td><td>1.6</td><td>5</td><td>0 · 苹果</td></tr><tr><td>5</td><td>1</td><td>8</td><td>0 · 苹果</td></tr><tr><td>6</td><td>7</td><td>5</td><td>1 · 橙子</td></tr><tr><td>7</td><td>8</td><td>2</td><td>1 · 橙子</td></tr><tr><td>8</td><td>8.5</td><td>7</td><td>1 · 橙子</td></tr><tr><td>9</td><td>9</td><td>4</td><td>1 · 橙子</td></tr><tr><td>10</td><td>9</td><td>9</td><td>1 · 橙子</td></tr><tr><td>11</td><td>2.5</td><td>5</td><td>1 · 橙子</td></tr></tbody></table></div></details><details class=\"ml-deeper\" id=\"mls15ValidationRecords\"><summary>查看完整12条验证记录</summary><p>用于比较C，不参与训练。均为课堂模拟；特征一为甜度，特征二为硬度，均在0～10；苹果0、橙子1。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>甜度x₁</th><th>硬度x₂</th><th>真实类别</th></tr></thead><tbody><tr><td>101</td><td>1.5</td><td>3</td><td>0 · 苹果</td></tr><tr><td>102</td><td>2</td><td>6</td><td>0 · 苹果</td></tr><tr><td>103</td><td>2.5</td><td>8</td><td>0 · 苹果</td></tr><tr><td>104</td><td>3.2</td><td>4</td><td>0 · 苹果</td></tr><tr><td>105</td><td>3.5</td><td>6</td><td>0 · 苹果</td></tr><tr><td>106</td><td>2</td><td>1.5</td><td>0 · 苹果</td></tr><tr><td>107</td><td>6.5</td><td>4</td><td>1 · 橙子</td></tr><tr><td>108</td><td>7.2</td><td>6</td><td>1 · 橙子</td></tr><tr><td>109</td><td>8</td><td>8</td><td>1 · 橙子</td></tr><tr><td>110</td><td>9.2</td><td>3</td><td>1 · 橙子</td></tr><tr><td>111</td><td>7.5</td><td>1.5</td><td>1 · 橙子</td></tr><tr><td>112</td><td>6.8</td><td>8.5</td><td>1 · 橙子</td></tr></tbody></table></div></details><h3>把一条分界线写成判断分数</h3><div class=\"ml-math\" data-tex=\"f(x)=w_1x_1+w_2x_2+b=w\\cdot x+b\">f(x)=w_1x_1+w_2x_2+b=w\\cdot x+b</div><p>x₁是甜度，x₂是硬度；w₁、w₂表示各特征怎样影响分数，b控制整体位置。f=0是分界，正负号表示哪一侧。默认例子f(x)=0.5x₁−2.5，分界就是x₁=5；这里硬度权重恰好为0。</p><div class=\"ml-note\">f是判断分数，不是概率。公式把苹果类别记为y=−1、橙子记为y=+1；数据表与Python仍用0/1，用2y−1即可转换。恰在分界时按工具的约定处理，不作为有把握的判断。</div>"
  },
  {
   "title": "点到线的距离、间隔宽度，怎样推出来？",
   "short": "距离与支持向量",
   "duration": "14分钟",
   "html": "<p class=\"ml-lead\">“间隔宽=2÷w的长度”不是凭空来的。先找到垂直方向，再把判断分数换成真实距离。</p><h3>1. w为什么垂直于分界线？</h3><p>在线上取两点a、q，都满足w·a+b=w·q+b=0。两式相减：</p><div class=\"ml-math\" data-tex=\"w\\cdot(a-q)=0\">w\\cdot(a-q)=0</div><p>点积为0表示两方向垂直。因此w垂直于沿线的方向，是分界线的法向量；它的长度为‖w‖=√(w₁²+w₂²)。下文假设w不为0。</p><h3>2. 沿这个垂直方向走到线，求出距离</h3><p>从样本x沿w方向退t倍w，落到垂足q=x−tw。把q代回直线方程：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}0&amp;=w\\cdot(x-tw)+b\\\\&amp;=f(x)-t\\|w\\|^2\\\\t&amp;=\\frac{f(x)}{\\|w\\|^2}\\\\d=\\|x-q\\|&amp;=|t|\\|w\\|=\\frac{|f(x)|}{\\|w\\|}\\end{aligned}\">\\begin{aligned}0&amp;=w\\cdot(x-tw)+b\\\\&amp;=f(x)-t\\|w\\|^2\\\\t&amp;=\\frac{f(x)}{\\|w\\|^2}\\\\d=\\|x-q\\|&amp;=|t|\\|w\\|=\\frac{|f(x)|}{\\|w\\|}\\end{aligned}</div><p>d是垂直距离，不是斜线图上沿横轴量出的长度。默认w=(0.5,0)、b=−2.5，苹果(3,3)的f=−1，距离|−1|/0.5=2。</p><h3>3. 为什么边缘写f=−1和f=+1？</h3><p>把w、b同时乘正数，不会改变f=0的分界，却会放大分数。所以要先约定分数的尺度：对于能完全分开的数据，将最近样本的yᵢf(xᵢ)缩放为1，所有样本便满足：</p><div class=\"ml-math\" data-tex=\"y_i f(x_i)\\ge1\">y_i f(x_i)\\ge1</div><p>苹果y=−1需f≤−1，橙子y=+1需f≥1。两条边缘各距分界1/‖w‖，总宽就是：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}M&amp;=\\frac1{\\|w\\|}+\\frac1{\\|w\\|}=\\frac2{\\|w\\|}\\\\\\max M&amp;\\ \\Longleftrightarrow\\ \\min\\frac12\\|w\\|^2\\end{aligned}\">\\begin{aligned}M&amp;=\\frac1{\\|w\\|}+\\frac1{\\|w\\|}=\\frac2{\\|w\\|}\\\\\\max M&amp;\\ \\Longleftrightarrow\\ \\min\\frac12\\|w\\|^2\\end{aligned}</div><p>等价关系是在上面尺度与约束固定之后成立；不能只把w缩小、忘记约束。默认‖w‖=0.5，所以M=4。平方保持大小顺序，乘1/2方便求导。</p><h3>4. 支持向量，为什么关键？</h3><p>本例1号(3,3)、2号(3,7)、6号(7,5)贴着间隔边缘。它们撑住当前通道，远处样本没有把它挤得更窄。允许违规后，通道内甚至分错的样本也可能成为支持向量。</p><details class=\"ml-deeper\"><summary>从优化约束，进一步说明“支持向量”</summary><p>给每条约束1−yᵢ(w·xᵢ+b)≤0配一个非负系数αᵢ，把约束加入目标，得到拉格朗日函数：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}L(w,b,\\alpha)&amp;=\\tfrac12\\|w\\|^2\\\\&amp;\\quad+\\sum_i\\alpha_i[1-y_i(w\\cdot x_i+b)]\\\\\\frac{\\partial L}{\\partial w}=0&amp;\\Rightarrow w=\\sum_i\\alpha_i y_i x_i\\\\\\frac{\\partial L}{\\partial b}=0&amp;\\Rightarrow\\sum_i\\alpha_i y_i=0\\end{aligned}\">\\begin{aligned}L(w,b,\\alpha)&amp;=\\tfrac12\\|w\\|^2\\\\&amp;\\quad+\\sum_i\\alpha_i[1-y_i(w\\cdot x_i+b)]\\\\\\frac{\\partial L}{\\partial w}=0&amp;\\Rightarrow w=\\sum_i\\alpha_i y_i x_i\\\\\\frac{\\partial L}{\\partial b}=0&amp;\\Rightarrow\\sum_i\\alpha_i y_i=0\\end{aligned}</div><p>在最优解还满足互补关系αᵢ[yᵢf(xᵢ)−1]=0。若点远在边缘外、yᵢf&gt;1，则αᵢ只能为0；αᵢ&gt;0的点才参与w的求和，这些就是支持向量。边缘上可能有重复约束，α也可能为0，所以以工具实际返回的点为准。</p><p>本例α₁=α₂=1/16、α₆=1/8，其余0：</p><div class=\"ml-math\" data-tex=\"w=-\\frac{(3,3)}{16}-\\frac{(3,7)}{16}+\\frac{(7,5)}8=(0.5,0)\">w=-\\frac{(3,3)}{16}-\\frac{(3,7)}{16}+\\frac{(7,5)}8=(0.5,0)</div><p>再将1号的f=−1代入，得b=−1−0.5×3=−2.5。这样公式与三个关键点对应起来；不需要先学会求解器才能读懂前面的距离。</p></details><div id=\"mls15MarginVisual\" data-mls15-visual-slot=\"margin\"></div>"
  },
  {
   "title": "有个样本不合群，C究竟惩罚什么？",
   "short": "铰链损失与C",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">现在加入11号橙子(2.5,5)，它在苹果一侧。SVM可以允许部分样本进入通道，甚至分错，用C决定这件事要付多大代价。</p><h3>1. 从“放宽多少”推出单条损失</h3><p>用ξᵢ（xi）表示第i条约束允许放宽的量：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}y_i f(x_i)&amp;\\ge1-\\xi_i,\\quad\\xi_i\\ge0\\\\\\Rightarrow\\ \\xi_i&amp;\\ge1-y_if(x_i),\\quad\\xi_i\\ge0\\\\\\xi_i^{\\rm 最小}&amp;=\\max(0,1-y_if(x_i))\\end{aligned}\">\\begin{aligned}y_i f(x_i)&amp;\\ge1-\\xi_i,\\quad\\xi_i\\ge0\\\\\\Rightarrow\\ \\xi_i&amp;\\ge1-y_if(x_i),\\quad\\xi_i\\ge0\\\\\\xi_i^{\\rm 最小}&amp;=\\max(0,1-y_if(x_i))\\end{aligned}</div><p>两条下限必须同时满足，所以取较大值。这个最小放宽量叫<b>铰链损失</b>，记为ℓᵢ。m=yᵢf是带类别方向的分数：正值表示在自己一侧，负值表示分错。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>m=yf</th><th>位置与判断</th><th>ℓ=max(0,1−m)</th></tr></thead><tbody><tr><td>1.5</td><td>分对且在间隔外</td><td>0</td></tr><tr><td>0.5</td><td>分对但进入间隔</td><td>0.5</td></tr><tr><td>−0.5</td><td>分错</td><td>1.5</td></tr></tbody></table></div><p>因此“有损失”不等于“分错”。本例用默认直线算11号：y=+1，f=0.5×2.5−2.5=−1.25，损失1−(−1.25)=2.25。</p><h3>2. 把宽间隔与全部违规放在同一个目标里</h3><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\min_{w,b,\\xi}\\quad&amp;\\tfrac12\\|w\\|^2+C\\sum_i\\xi_i\\\\\\text{满足}\\quad&amp;y_if(x_i)\\ge1-\\xi_i,\\ \\xi_i\\ge0\\\\\\Downarrow\\quad J(w,b)&amp;=\\tfrac12\\|w\\|^2\\\\&amp;\\quad+C\\sum_i\\max(0,1-y_if(x_i))\\end{aligned}\">\\begin{aligned}\\min_{w,b,\\xi}\\quad&amp;\\tfrac12\\|w\\|^2+C\\sum_i\\xi_i\\\\\\text{满足}\\quad&amp;y_if(x_i)\\ge1-\\xi_i,\\ \\xi_i\\ge0\\\\\\Downarrow\\quad J(w,b)&amp;=\\tfrac12\\|w\\|^2\\\\&amp;\\quad+C\\sum_i\\max(0,1-y_if(x_i))\\end{aligned}</div><p>第一项偏好更小的‖w‖、更宽的间隔；第二项是所有训练样本的损失总和乘C。C小更容忍违规，C大更重视压低损失；C不是学习率，也不表示训练轮数。</p><p>默认w=(0.5,0)时第一项0.5×0.5²=0.125，其余干净样本损失0，11号损失2.25，所以C=0.2时J=0.125+0.2×2.25=0.575。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>C</th><th>间隔宽≈</th><th>训练正确 / 11</th><th>验证正确 / 12</th></tr></thead><tbody><tr><td>0.05</td><td>6.667</td><td>10/11</td><td>12/12</td></tr><tr><td>0.2</td><td>4.000</td><td>10/11</td><td>12/12</td></tr><tr><td>1</td><td>4.000</td><td>10/11</td><td>12/12</td></tr><tr><td>5</td><td>4.000</td><td>10/11</td><td>12/12</td></tr></tbody></table></div><p>本例C=0.2、1、5的线几乎相同；C越大不意味着一定能改对11号，也不保证验证更准。软间隔的通道可以有样本在里面，不能再称为完全无样本的空白带。</p><div class=\"ml-note\">不同C对应不同目标，不能比较J的大小来选C；应看同一份验证。验证用于选参，最后验收另需独立测试，本课没有独立测试。实际工具有小数误差，参考表按显示位数取近似。</div>"
  },
  {
   "title": "圆环分不开，核函数怎样帮忙？",
   "short": "换描述与核函数",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">内圈苹果、外圈橙子，一条直线很难把它们完全隔开。换一种描述，原来弯的边界可以变得容易表达。</p><h3>1. 先用“离中心多远”想明白换描述</h3><div class=\"ml-math\" data-tex=\"r^2=(x_1-5)^2+(x_2-5)^2\">r^2=(x_1-5)^2+(x_2-5)^2</div><p>内圈的r²较小，外圈较大。在r²这列上设一个门槛，回到原图就对应一个圆。这只是帮助理解“换描述”的简单例子；RBF并不是只增加这一列。</p><div id=\"mls15KernelVisual\" data-mls15-kernel-slot></div><h3>2. 从点积，走到核函数</h3><p>前面支持向量公式w=Σαᵢyᵢxᵢ代入分数，可写成支持向量与新点的点积：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}f(x)&amp;=\\sum_i\\alpha_i y_i(x_i\\cdot x)+b\\\\\\text{换描述后}\\quad f(x)&amp;=\\sum_i\\alpha_i y_i K(x_i,x)+b\\\\K(x,z)&amp;=\\phi(x)\\cdot\\phi(z)\\end{aligned}\">\\begin{aligned}f(x)&amp;=\\sum_i\\alpha_i y_i(x_i\\cdot x)+b\\\\\\text{换描述后}\\quad f(x)&amp;=\\sum_i\\alpha_i y_i K(x_i,x)+b\\\\K(x,z)&amp;=\\phi(x)\\cdot\\phi(z)\\end{aligned}</div><p>φ表示新的特征描述，K叫核函数：直接计算新描述中的点积，不必逐列写出φ。这里的α是支持向量系数，与第14课的平滑α不是同一个量。</p><h3>3. RBF怎样衡量近不近？</h3><div class=\"ml-math\" data-tex=\"K(x,z)=\\exp(-\\gamma\\|x-z\\|^2)\">K(x,z)=\\exp(-\\gamma\\|x-z\\|^2)</div><p>γ读作gamma，控制相似度随距离下降多快。相同点距离0，相似度e⁰=1；距离1、γ=0.3时e⁻⁰·³≈0.741，距离2时e⁻¹·²≈0.301。γ越大，影响越集中在附近。多个支持向量共同决定弯曲边界，不是画一个固定圆模板。</p><details class=\"ml-deeper\" id=\"mls15RingTrainRecords\"><summary>查看完整24条圆环训练记录</summary><p>用于两种核函数的训练。坐标显示六位小数，代码保留完整精度。均为课堂模拟；特征一为甜度，特征二为硬度，均在0～10；苹果0、橙子1。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>甜度x₁</th><th>硬度x₂</th><th>真实类别</th></tr></thead><tbody><tr><td>201</td><td>6.286297</td><td>5</td><td>0 · 苹果</td></tr><tr><td>202</td><td>6.094675</td><td>5.782392</td><td>0 · 苹果</td></tr><tr><td>203</td><td>5.653681</td><td>5.854934</td><td>0 · 苹果</td></tr><tr><td>204</td><td>4.918385</td><td>6.083302</td><td>0 · 苹果</td></tr><tr><td>205</td><td>4.289796</td><td>6.151708</td><td>0 · 苹果</td></tr><tr><td>206</td><td>3.976015</td><td>5.758283</td><td>0 · 苹果</td></tr><tr><td>207</td><td>3.979919</td><td>4.874224</td><td>0 · 苹果</td></tr><tr><td>208</td><td>3.958785</td><td>4.465941</td><td>0 · 苹果</td></tr><tr><td>209</td><td>4.243689</td><td>3.845855</td><td>0 · 苹果</td></tr><tr><td>210</td><td>5.147488</td><td>3.82577</td><td>0 · 苹果</td></tr><tr><td>211</td><td>5.411701</td><td>4.061985</td><td>0 · 苹果</td></tr><tr><td>212</td><td>6.106145</td><td>4.392897</td><td>0 · 苹果</td></tr><tr><td>213</td><td>8.335768</td><td>6.298393</td><td>1 · 橙子</td></tr><tr><td>214</td><td>7.445376</td><td>7.347083</td><td>1 · 橙子</td></tr><tr><td>215</td><td>6.086615</td><td>8.034472</td><td>1 · 橙子</td></tr><tr><td>216</td><td>3.680729</td><td>8.194369</td><td>1 · 橙子</td></tr><tr><td>217</td><td>2.720299</td><td>7.737443</td><td>1 · 橙子</td></tr><tr><td>218</td><td>1.817926</td><td>5.882108</td><td>1 · 橙子</td></tr><tr><td>219</td><td>1.951254</td><td>3.837549</td><td>1 · 橙子</td></tr><tr><td>220</td><td>2.203274</td><td>2.840764</td><td>1 · 橙子</td></tr><tr><td>221</td><td>4.325393</td><td>1.56276</td><td>1 · 橙子</td></tr><tr><td>222</td><td>5.95482</td><td>1.903637</td><td>1 · 橙子</td></tr><tr><td>223</td><td>7.066976</td><td>2.378509</td><td>1 · 橙子</td></tr><tr><td>224</td><td>8.539536</td><td>4.493109</td><td>1 · 橙子</td></tr></tbody></table></div></details><details class=\"ml-deeper\" id=\"mls15RingValidationRecords\"><summary>查看完整16条圆环验证记录</summary><p>新角度记录，不参与训练。均为课堂模拟；特征一为甜度，特征二为硬度，均在0～10；苹果0、橙子1。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>甜度x₁</th><th>硬度x₂</th><th>真实类别</th></tr></thead><tbody><tr><td>301</td><td>6.250756</td><td>5.30028</td><td>0 · 苹果</td></tr><tr><td>302</td><td>5.588694</td><td>6.209913</td><td>0 · 苹果</td></tr><tr><td>303</td><td>4.885666</td><td>6.070111</td><td>0 · 苹果</td></tr><tr><td>304</td><td>4.033689</td><td>5.496435</td><td>0 · 苹果</td></tr><tr><td>305</td><td>3.694011</td><td>4.646145</td><td>0 · 苹果</td></tr><tr><td>306</td><td>4.215172</td><td>3.996216</td><td>0 · 苹果</td></tr><tr><td>307</td><td>5.360434</td><td>4.037466</td><td>0 · 苹果</td></tr><tr><td>308</td><td>5.966165</td><td>4.339794</td><td>0 · 苹果</td></tr><tr><td>309</td><td>7.648905</td><td>7.407586</td><td>1 · 橙子</td></tr><tr><td>310</td><td>5.59877</td><td>8.336186</td><td>1 · 橙子</td></tr><tr><td>311</td><td>3.325602</td><td>7.754114</td><td>1 · 橙子</td></tr><tr><td>312</td><td>1.545203</td><td>5.094053</td><td>1 · 橙子</td></tr><tr><td>313</td><td>1.939636</td><td>3.176597</td><td>1 · 橙子</td></tr><tr><td>314</td><td>4.455342</td><td>1.743153</td><td>1 · 橙子</td></tr><tr><td>315</td><td>7.177814</td><td>2.570335</td><td>1 · 橙子</td></tr><tr><td>316</td><td>8.390733</td><td>4.006568</td><td>1 · 橙子</td></tr></tbody></table></div></details><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>同一圆环数据</th><th>训练正确 / 24</th><th>验证正确 / 16</th></tr></thead><tbody><tr><td>线性核</td><td>15/24</td><td>9/16</td></tr><tr><td>RBF核（γ=0.3）</td><td>24/24</td><td>16/16</td></tr></tbody></table></div><p>本例RBF分得更好，不代表任何数据都应选RBF。特征单位影响距离，实际使用应先按训练数据拟合缩放；本课两列均为0～10。</p><div class=\"ml-note\">线性模型的2/‖w‖能直接画在原二维坐标中；RBF的间隔在新特征空间里，不能把原图上弯曲区域的宽度直接当成同一个数。本课C与核函数参考由本地scikit-learn 1.6.1实际计算。</div>"
  },
  {
   "title": "四格短Python，核对间隔、损失与预测",
   "short": "用代码核对",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">数据 → 线性训练与损失 → 比较C → 圆环与核。代码已写好，按顺序运行。</p><p>公式负责说明为什么，代码负责核对数值。正文与配图是固定参考，下面显示当前编辑代码的真实输出；训练只用训练数据。</p><div id=\"mls15PythonControls\"></div><div data-mls15-code-slot=\"data\"></div><div data-mls15-code-slot=\"train\"></div><div data-mls15-code-slot=\"compare\"></div><div data-mls15-code-slot=\"kernel\"></div><div id=\"mls15Reflection\"></div><section class=\"ml-finish\"><h3>学完带走讲义与记录</h3><p>填写并点击“保存这份说明”后，再下载学习记录TXT交给老师。TXT包含题目、学生信息和已保存回答；Notebook保留完整讲义、代码与实际输出。</p><p>客户端无需安装Python，全部运行资源随网站本地提供。Notebook保留完整推导、所有数据、配图步骤、当前代码和实际输出；菜单往返留草稿，刷新重来。需要留存请下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-mls15-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-mls15-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reference": {
  "clean": {
   "kernel": "linear",
   "C": 5,
   "gamma": 0.3,
   "coef": [
    0.499999997952,
    0
   ],
   "b": -2.4999999911253337,
   "support": [
    0,
    1,
    5
   ],
   "vectors": [
    [
     3,
     3
    ],
    [
     3,
     7
    ],
    [
     7,
     5
    ]
   ],
   "dual": [
    -0.06249999974399997,
    -0.062499999744,
    0.12499999948799999
   ],
   "trainCorrect": 10,
   "validCorrect": 10,
   "hinge": 1.0922664994694742e-8,
   "width": 4.000000016384
  },
  "comparison": [
   {
    "C": 0.05,
    "model": {
     "kernel": "linear",
     "C": 0.05,
     "gamma": 0.3,
     "coef": [
      0.2985074753890622,
      -0.029850749712788283
     ],
     "b": -1.3283583192689898,
     "support": [
      0,
      1,
      3,
      5,
      6,
      7,
      10
     ],
     "vectors": [
      [
       3,
       3
      ],
      [
       3,
       7
      ],
      [
       1.6,
       5
      ],
      [
       7,
       5
      ],
      [
       8,
       2
      ],
      [
       8.5,
       7
      ],
      [
       2.5,
       5
      ]
     ],
     "dual": [
      -0.05,
      -0.05,
      -0.01887948512840911,
      0.05,
      0.0135219439939213,
      0.0053575411344878145,
      0.05
     ],
     "trainCorrect": 10,
     "validCorrect": 12,
     "hinge": 2.9552238781718296,
     "width": 6.66674888590738
    },
    "training": {
     "n": 11,
     "correct": 10,
     "accuracy": 0.9090909090909091,
     "rows": [
      {
       "id": 1,
       "x": 3,
       "y": 3,
       "label": 0,
       "score": -0.5223881422401682,
       "signed": 0.5223881422401682,
       "hinge": 0.47761185775983184,
       "prediction": 0,
       "distance": 1.7413152826454334
      },
      {
       "id": 2,
       "x": 3,
       "y": 7,
       "label": 0,
       "score": -0.6417911410913213,
       "signed": 0.6417911410913213,
       "hinge": 0.3582088589086787,
       "prediction": 0,
       "distance": 2.139330187427896
      },
      {
       "id": 3,
       "x": 1,
       "y": 2,
       "label": 0,
       "score": -1.0895523433055043,
       "signed": 1.0895523433055043,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.6318859354348727
      },
      {
       "id": 4,
       "x": 1.6,
       "y": 5,
       "label": 0,
       "score": -1.0000001072104316,
       "signed": 1.0000001072104316,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.3333748003262027
      },
      {
       "id": 5,
       "x": 1,
       "y": 8,
       "label": 0,
       "score": -1.268656841582234,
       "signed": 1.268656841582234,
       "hinge": 0,
       "prediction": 0,
       "distance": 4.228908292608566
      },
      {
       "id": 6,
       "x": 7,
       "y": 5,
       "label": 1,
       "score": 0.6119402598905042,
       "signed": 0.6119402598905042,
       "hinge": 0.38805974010949584,
       "prediction": 1,
       "distance": 2.0398260229334455
      },
      {
       "id": 7,
       "x": 8,
       "y": 2,
       "label": 1,
       "score": 0.9999999844179313,
       "signed": 0.9999999844179313,
       "hinge": 1.5582068746411437e-8,
       "prediction": 1,
       "distance": 3.33337439101282
      },
      {
       "id": 8,
       "x": 8.5,
       "y": 7,
       "label": 1,
       "score": 0.999999973548521,
       "signed": 0.999999973548521,
       "hinge": 2.645147900715017e-8,
       "prediction": 1,
       "distance": 3.3333743547810055
      },
      {
       "id": 9,
       "x": 9,
       "y": 4,
       "label": 1,
       "score": 1.238805960381417,
       "signed": 1.238805960381417,
       "hinge": 0,
       "prediction": 1,
       "distance": 4.129404128114117
      },
      {
       "id": 10,
       "x": 9,
       "y": 9,
       "label": 1,
       "score": 1.0895522118174752,
       "signed": 1.0895522118174752,
       "hinge": 0,
       "prediction": 1,
       "distance": 3.631885497136037
      },
      {
       "id": 11,
       "x": 2.5,
       "y": 5,
       "label": 1,
       "score": -0.7313433793602757,
       "signed": -0.7313433793602757,
       "hinge": 1.7313433793602757,
       "prediction": 0,
       "distance": 2.437841329782928
      }
     ]
    },
    "validation": {
     "n": 12,
     "correct": 12,
     "accuracy": 1,
     "rows": [
      {
       "id": 101,
       "x": 1.5,
       "y": 3,
       "label": 0,
       "score": -0.9701493553237615,
       "signed": 0.9701493553237615,
       "hinge": 0.029850644676238547,
       "prediction": 0,
       "distance": 3.2338710668842245
      },
      {
       "id": 102,
       "x": 2,
       "y": 6,
       "label": 0,
       "score": -0.9104478667675951,
       "signed": 0.9104478667675951,
       "hinge": 0.08955213323240485,
       "prediction": 0,
       "distance": 3.0348636507248075
      },
      {
       "id": 103,
       "x": 2.5,
       "y": 8,
       "label": 0,
       "score": -0.8208956284986406,
       "signed": 0.8208956284986406,
       "hinge": 0.17910437150135938,
       "prediction": 0,
       "distance": 2.7363525083697753
      },
      {
       "id": 104,
       "x": 3.2,
       "y": 4,
       "label": 0,
       "score": -0.49253739687514386,
       "signed": 0.49253739687514386,
       "hinge": 0.5074626031248561,
       "prediction": 0,
       "distance": 1.641811570942543
      },
      {
       "id": 105,
       "x": 3.5,
       "y": 6,
       "label": 0,
       "score": -0.46268665368400186,
       "signed": 0.46268665368400186,
       "hinge": 0.5373133463159981,
       "prediction": 0,
       "distance": 1.5423078664860164
      },
      {
       "id": 106,
       "x": 2,
       "y": 1.5,
       "label": 0,
       "score": -0.7761194930600479,
       "signed": 0.7761194930600479,
       "hinge": 0.2238805069399521,
       "prediction": 0,
       "distance": 2.5870968828445373
      },
      {
       "id": 107,
       "x": 6.5,
       "y": 4,
       "label": 1,
       "score": 0.4925372719087613,
       "signed": 0.4925372719087613,
       "hinge": 0.5074627280912387,
       "prediction": 1,
       "distance": 1.6418111543827971
      },
      {
       "id": 108,
       "x": 7.2,
       "y": 6,
       "label": 1,
       "score": 0.6417910052555282,
       "signed": 0.6417910052555282,
       "hinge": 0.35820899474447176,
       "prediction": 1,
       "distance": 2.139329734636335
      },
      {
       "id": 109,
       "x": 8,
       "y": 8,
       "label": 1,
       "score": 0.8208954861412014,
       "signed": 0.8208954861412014,
       "hinge": 0.17910451385879855,
       "prediction": 1,
       "distance": 2.736352033839126
      },
      {
       "id": 110,
       "x": 9.2,
       "y": 3,
       "label": 1,
       "score": 1.328358205172017,
       "signed": 1.328358205172017,
       "hinge": 0,
       "prediction": 1,
       "distance": 4.427915292208235
      },
      {
       "id": 111,
       "x": 7.5,
       "y": 1.5,
       "label": 1,
       "score": 0.8656716215797944,
       "signed": 0.8656716215797944,
       "hinge": 0.13432837842020562,
       "prediction": 1,
       "distance": 2.8856076593643643
      },
      {
       "id": 112,
       "x": 6.8,
       "y": 8.5,
       "label": 1,
       "score": 0.4477611408179325,
       "signed": 0.4477611408179325,
       "hinge": 0.5522388591820675,
       "prediction": 1,
       "distance": 1.4925555433502844
      }
     ]
    }
   },
   {
    "C": 0.2,
    "model": {
     "kernel": "linear",
     "C": 0.2,
     "gamma": 0.3,
     "coef": [
      0.49999999926067473,
      -1.4786518676146443e-9
     ],
     "b": -2.499999989403,
     "support": [
      0,
      1,
      5,
      10
     ],
     "vectors": [
      [
       3,
       3
      ],
      [
       3,
       7
      ],
      [
       7,
       5
      ],
      [
       2.5,
       5
      ]
     ],
     "dual": [
      -0.17499999953792147,
      -0.17500000027724721,
      0.14999999981516868,
      0.2
     ],
     "trainCorrect": 10,
     "validCorrect": 12,
     "hinge": 2.2500000045591784,
     "width": 4.000000005914602
    },
    "training": {
     "n": 11,
     "correct": 10,
     "accuracy": 0.9090909090909091,
     "rows": [
      {
       "id": 1,
       "x": 3,
       "y": 3,
       "label": 0,
       "score": -0.9999999960569312,
       "signed": 0.9999999960569312,
       "hinge": 3.943068760392521e-9,
       "prediction": 0,
       "distance": 1.9999999950711635
      },
      {
       "id": 2,
       "x": 3,
       "y": 7,
       "label": 0,
       "score": -1.0000000019715387,
       "signed": 1.0000000019715387,
       "hinge": 0,
       "prediction": 0,
       "distance": 2.0000000069003785
      },
      {
       "id": 3,
       "x": 1,
       "y": 2,
       "label": 0,
       "score": -1.9999999930996288,
       "signed": 1.9999999930996288,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.99999999211386
      },
      {
       "id": 4,
       "x": 1.6,
       "y": 5,
       "label": 0,
       "score": -1.6999999979791796,
       "signed": 1.6999999979791796,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.400000000985771
      },
      {
       "id": 5,
       "x": 1,
       "y": 8,
       "label": 0,
       "score": -2.0000000019715403,
       "signed": 2.0000000019715403,
       "hinge": 0,
       "prediction": 0,
       "distance": 4.000000009857683
      },
      {
       "id": 6,
       "x": 7,
       "y": 5,
       "label": 1,
       "score": 0.9999999980284637,
       "signed": 0.9999999980284637,
       "hinge": 1.9715362675754022e-9,
       "prediction": 1,
       "distance": 1.9999999990142285
      },
      {
       "id": 7,
       "x": 8,
       "y": 2,
       "label": 1,
       "score": 1.5000000017250943,
       "signed": 1.5000000017250943,
       "hinge": 0,
       "prediction": 1,
       "distance": 3.00000000788614
      },
      {
       "id": 8,
       "x": 8.5,
       "y": 7,
       "label": 1,
       "score": 1.7499999939621724,
       "signed": 1.7499999939621724,
       "hinge": 0,
       "prediction": 1,
       "distance": 3.4999999930996215
      },
      {
       "id": 9,
       "x": 9,
       "y": 4,
       "label": 1,
       "score": 1.9999999980284655,
       "signed": 1.9999999980284655,
       "hinge": 0,
       "prediction": 1,
       "distance": 4.000000001971533
      },
      {
       "id": 10,
       "x": 9,
       "y": 9,
       "label": 1,
       "score": 1.9999999906352062,
       "signed": 1.9999999906352062,
       "hinge": 0,
       "prediction": 1,
       "distance": 3.9999999871850145
      },
      {
       "id": 11,
       "x": 2.5,
       "y": 5,
       "label": 1,
       "score": -1.2499999986445722,
       "signed": -1.2499999986445722,
       "hinge": 2.2499999986445722,
       "prediction": 0,
       "distance": 2.500000000985771
      }
     ]
    },
    "validation": {
     "n": 12,
     "correct": 12,
     "accuracy": 1,
     "rows": [
      {
       "id": 101,
       "x": 1.5,
       "y": 3,
       "label": 0,
       "score": -1.7499999949479434,
       "signed": 1.7499999949479434,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.4999999950711635
      },
      {
       "id": 102,
       "x": 2,
       "y": 6,
       "label": 0,
       "score": -1.4999999997535616,
       "signed": 1.4999999997535616,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.0000000039430748
      },
      {
       "id": 103,
       "x": 2.5,
       "y": 8,
       "label": 0,
       "score": -1.2500000030805278,
       "signed": 1.2500000030805278,
       "hinge": 0,
       "prediction": 0,
       "distance": 2.5000000098576822
      },
      {
       "id": 104,
       "x": 3.2,
       "y": 4,
       "label": 0,
       "score": -0.8999999976834481,
       "signed": 0.8999999976834481,
       "hinge": 0.10000000231655193,
       "prediction": 0,
       "distance": 1.799999998028467
      },
      {
       "id": 105,
       "x": 3.5,
       "y": 6,
       "label": 0,
       "score": -0.7500000008625496,
       "signed": 0.7500000008625496,
       "hinge": 0.2499999991374504,
       "prediction": 0,
       "distance": 1.500000003943075
      },
      {
       "id": 106,
       "x": 2,
       "y": 1.5,
       "label": 0,
       "score": -1.4999999930996282,
       "signed": 1.4999999930996282,
       "hinge": 0,
       "prediction": 0,
       "distance": 2.999999990635208
      },
      {
       "id": 107,
       "x": 6.5,
       "y": 4,
       "label": 1,
       "score": 0.7499999998767786,
       "signed": 0.7499999998767786,
       "hinge": 0.25000000012322143,
       "prediction": 1,
       "distance": 1.500000001971533
      },
      {
       "id": 108,
       "x": 7.2,
       "y": 6,
       "label": 1,
       "score": 1.0999999964019471,
       "signed": 1.0999999964019471,
       "hinge": 0,
       "prediction": 1,
       "distance": 2.1999999960569254
      },
      {
       "id": 109,
       "x": 8,
       "y": 8,
       "label": 1,
       "score": 1.499999992853183,
       "signed": 1.499999992853183,
       "hinge": 0,
       "prediction": 1,
       "distance": 2.9999999901423178
      },
      {
       "id": 110,
       "x": 9.2,
       "y": 3,
       "label": 1,
       "score": 2.099999999359252,
       "signed": 2.099999999359252,
       "hinge": 0,
       "prediction": 1,
       "distance": 4.200000004928837
      },
      {
       "id": 111,
       "x": 7.5,
       "y": 1.5,
       "label": 1,
       "score": 1.2500000028340827,
       "signed": 1.2500000028340827,
       "hinge": 0,
       "prediction": 1,
       "distance": 2.500000009364792
      },
      {
       "id": 112,
       "x": 6.8,
       "y": 8.5,
       "label": 1,
       "score": 0.8999999930010474,
       "signed": 0.8999999930010474,
       "hinge": 0.10000000699895262,
       "prediction": 1,
       "distance": 1.7999999886636657
      }
     ]
    }
   },
   {
    "C": 1,
    "model": {
     "kernel": "linear",
     "C": 1,
     "gamma": 0.3,
     "coef": [
      0.4999999988229895,
      -2.3540227545026937e-9
     ],
     "b": -2.499999983129508,
     "support": [
      0,
      1,
      5,
      10
     ],
     "vectors": [
      [
       3,
       3
      ],
      [
       3,
       7
      ],
      [
       7,
       5
      ],
      [
       2.5,
       5
      ]
     ],
     "dual": [
      -0.6249999992643678,
      -0.6250000004413795,
      0.24999999970574738,
      1
     ],
     "trainCorrect": 10,
     "validCorrect": 12,
     "hinge": 2.250000007258239,
     "width": 4.000000009416084
    },
    "training": {
     "n": 11,
     "correct": 10,
     "accuracy": 0.9090909090909091,
     "rows": [
      {
       "id": 1,
       "x": 3,
       "y": 3,
       "label": 0,
       "score": -0.9999999937226076,
       "signed": 0.9999999937226076,
       "hinge": 6.2773923836800805e-9,
       "prediction": 0,
       "distance": 1.9999999921532572
      },
      {
       "id": 2,
       "x": 3,
       "y": 7,
       "label": 0,
       "score": -1.0000000031386986,
       "signed": 1.0000000031386986,
       "hinge": 0,
       "prediction": 0,
       "distance": 2.0000000109854392
      },
      {
       "id": 3,
       "x": 1,
       "y": 2,
       "label": 0,
       "score": -1.9999999890145639,
       "signed": 1.9999999890145639,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.9999999874452117
      },
      {
       "id": 4,
       "x": 1.6,
       "y": 5,
       "label": 0,
       "score": -1.6999999967828385,
       "signed": 1.6999999967828385,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.4000000015693486
      },
      {
       "id": 5,
       "x": 1,
       "y": 8,
       "label": 0,
       "score": -2.0000000031387004,
       "signed": 2.0000000031387004,
       "hinge": 0,
       "prediction": 0,
       "distance": 4.000000015693485
      },
      {
       "id": 6,
       "x": 7,
       "y": 5,
       "label": 1,
       "score": 0.9999999968613049,
       "signed": 0.9999999968613049,
       "hinge": 3.1386950816170156e-9,
       "prediction": 1,
       "distance": 1.9999999984306518
      },
      {
       "id": 7,
       "x": 8,
       "y": 2,
       "label": 1,
       "score": 1.5000000027463627,
       "signed": 1.5000000027463627,
       "hinge": 0,
       "prediction": 1,
       "distance": 3.0000000125547883
      },
      {
       "id": 8,
       "x": 8.5,
       "y": 7,
       "label": 1,
       "score": 1.7499999903877437,
       "signed": 1.7499999903877437,
       "hinge": 0,
       "prediction": 1,
       "distance": 3.4999999890145608
      },
      {
       "id": 9,
       "x": 9,
       "y": 4,
       "label": 1,
       "score": 1.9999999968613067,
       "signed": 1.9999999968613067,
       "hinge": 0,
       "prediction": 1,
       "distance": 4.000000003138697
      },
      {
       "id": 10,
       "x": 9,
       "y": 9,
       "label": 1,
       "score": 1.999999985091193,
       "signed": 1.999999985091193,
       "hinge": 0,
       "prediction": 1,
       "distance": 3.9999999795984698
      },
      {
       "id": 11,
       "x": 2.5,
       "y": 5,
       "label": 1,
       "score": -1.2499999978421479,
       "signed": -1.2499999978421479,
       "hinge": 2.249999997842148,
       "prediction": 0,
       "distance": 2.500000001569348
      }
     ]
    },
    "validation": {
     "n": 12,
     "correct": 12,
     "accuracy": 1,
     "rows": [
      {
       "id": 101,
       "x": 1.5,
       "y": 3,
       "label": 0,
       "score": -1.7499999919570919,
       "signed": 1.7499999919570919,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.499999992153257
      },
      {
       "id": 102,
       "x": 2,
       "y": 6,
       "label": 0,
       "score": -1.4999999996076654,
       "signed": 1.4999999996076654,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.0000000062773937
      },
      {
       "id": 103,
       "x": 2.5,
       "y": 8,
       "label": 0,
       "score": -1.2500000049042161,
       "signed": 1.2500000049042161,
       "hinge": 0,
       "prediction": 0,
       "distance": 2.5000000156934847
      },
      {
       "id": 104,
       "x": 3.2,
       "y": 4,
       "label": 0,
       "score": -0.8999999963120324,
       "signed": 0.8999999963120324,
       "hinge": 0.10000000368796758,
       "prediction": 0,
       "distance": 1.7999999968613025
      },
      {
       "id": 105,
       "x": 3.5,
       "y": 6,
       "label": 0,
       "score": -0.7500000013731811,
       "signed": 0.7500000013731811,
       "hinge": 0.24999999862681888,
       "prediction": 0,
       "distance": 1.5000000062773937
      },
      {
       "id": 106,
       "x": 2,
       "y": 1.5,
       "label": 0,
       "score": -1.499999989014563,
       "signed": 1.499999989014563,
       "hinge": 0,
       "prediction": 0,
       "distance": 2.999999985091189
      },
      {
       "id": 107,
       "x": 6.5,
       "y": 4,
       "label": 1,
       "score": 0.7499999998038329,
       "signed": 0.7499999998038329,
       "hinge": 0.2500000001961671,
       "prediction": 1,
       "distance": 1.5000000031386973
      },
      {
       "id": 108,
       "x": 7.2,
       "y": 6,
       "label": 1,
       "score": 1.0999999942718803,
       "signed": 1.0999999942718803,
       "hinge": 0,
       "prediction": 1,
       "distance": 2.199999993722607
      },
      {
       "id": 109,
       "x": 8,
       "y": 8,
       "label": 1,
       "score": 1.4999999886222262,
       "signed": 1.4999999886222262,
       "hinge": 0,
       "prediction": 1,
       "distance": 2.9999999843065153
      },
      {
       "id": 110,
       "x": 9.2,
       "y": 3,
       "label": 1,
       "score": 2.099999998979927,
       "signed": 2.099999998979927,
       "hinge": 0,
       "prediction": 1,
       "distance": 4.200000007846742
      },
      {
       "id": 111,
       "x": 7.5,
       "y": 1.5,
       "label": 1,
       "score": 1.2500000045118793,
       "signed": 1.2500000045118793,
       "hinge": 0,
       "prediction": 1,
       "distance": 2.500000014908811
      },
      {
       "id": 112,
       "x": 6.8,
       "y": 8.5,
       "label": 1,
       "score": 0.8999999888576271,
       "signed": 0.8999999888576271,
       "hinge": 0.10000001114237289,
       "prediction": 1,
       "distance": 1.799999981952492
      }
     ]
    }
   },
   {
    "C": 5,
    "model": {
     "kernel": "linear",
     "C": 5,
     "gamma": 0.3,
     "coef": [
      0.4999999989132107,
      -2.173575097685898e-9
     ],
     "b": -2.499999984422694,
     "support": [
      0,
      1,
      5,
      10
     ],
     "vectors": [
      [
       3,
       3
      ],
      [
       3,
       7
      ],
      [
       7,
       5
      ],
      [
       2.5,
       5
      ]
     ],
     "dual": [
      -2.8749999993207584,
      -2.8750000004075456,
      0.7499999997283032,
      5
     ],
     "trainCorrect": 10,
     "validCorrect": 12,
     "hinge": 2.2500000067019035,
     "width": 4.000000008694315
    },
    "training": {
     "n": 11,
     "correct": 10,
     "accuracy": 0.9090909090909091,
     "rows": [
      {
       "id": 1,
       "x": 3,
       "y": 3,
       "label": 0,
       "score": -0.9999999942037872,
       "signed": 0.9999999942037872,
       "hinge": 5.796212843023341e-9,
       "prediction": 0,
       "distance": 1.9999999927547316
      },
      {
       "id": 2,
       "x": 3,
       "y": 7,
       "label": 0,
       "score": -1.0000000028980875,
       "signed": 1.0000000028980875,
       "hinge": 0,
       "prediction": 0,
       "distance": 2.0000000101433324
      },
      {
       "id": 3,
       "x": 1,
       "y": 2,
       "label": 0,
       "score": -1.9999999898566334,
       "signed": 1.9999999898566334,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.9999999884075814
      },
      {
       "id": 4,
       "x": 1.6,
       "y": 5,
       "label": 0,
       "score": -1.6999999970294324,
       "signed": 1.6999999970294324,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.4000000014490324
      },
      {
       "id": 5,
       "x": 1,
       "y": 8,
       "label": 0,
       "score": -2.000000002898084,
       "signed": 2.000000002898084,
       "hinge": 0,
       "prediction": 0,
       "distance": 4.000000014490483
      },
      {
       "id": 6,
       "x": 7,
       "y": 5,
       "label": 1,
       "score": 0.9999999971019053,
       "signed": 0.9999999971019053,
       "hinge": 2.8980946531476093e-9,
       "prediction": 1,
       "distance": 1.999999998550968
      },
      {
       "id": 7,
       "x": 8,
       "y": 2,
       "label": 1,
       "score": 1.5000000025358413,
       "signed": 1.5000000025358413,
       "hinge": 0,
       "prediction": 1,
       "distance": 3.0000000115924186
      },
      {
       "id": 8,
       "x": 8.5,
       "y": 7,
       "label": 1,
       "score": 1.7499999911245712,
       "signed": 1.7499999911245712,
       "hinge": 0,
       "prediction": 1,
       "distance": 3.4999999898566676
      },
      {
       "id": 9,
       "x": 9,
       "y": 4,
       "label": 1,
       "score": 1.9999999971019018,
       "signed": 1.9999999971019018,
       "hinge": 0,
       "prediction": 1,
       "distance": 4.000000002898118
      },
      {
       "id": 10,
       "x": 9,
       "y": 9,
       "label": 1,
       "score": 1.9999999862340263,
       "signed": 1.9999999862340263,
       "hinge": 0,
       "prediction": 1,
       "distance": 3.999999981162367
      },
      {
       "id": 11,
       "x": 2.5,
       "y": 5,
       "label": 1,
       "score": -1.2499999980075427,
       "signed": -1.2499999980075427,
       "hinge": 2.2499999980075427,
       "prediction": 0,
       "distance": 2.500000001449032
      }
     ]
    },
    "validation": {
     "n": 12,
     "correct": 12,
     "accuracy": 1,
     "rows": [
      {
       "id": 101,
       "x": 1.5,
       "y": 3,
       "label": 0,
       "score": -1.7499999925736032,
       "signed": 1.7499999925736032,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.4999999927547316
      },
      {
       "id": 102,
       "x": 2,
       "y": 6,
       "label": 0,
       "score": -1.4999999996377231,
       "signed": 1.4999999996377231,
       "hinge": 0,
       "prediction": 0,
       "distance": 3.000000005796182
      },
      {
       "id": 103,
       "x": 2.5,
       "y": 8,
       "label": 0,
       "score": -1.250000004528268,
       "signed": 1.250000004528268,
       "hinge": 0,
       "prediction": 0,
       "distance": 2.5000000144904826
      },
      {
       "id": 104,
       "x": 3.2,
       "y": 4,
       "label": 0,
       "score": -0.8999999965947201,
       "signed": 0.8999999965947201,
       "hinge": 0.10000000340527992,
       "prediction": 0,
       "distance": 1.7999999971018816
      },
      {
       "id": 105,
       "x": 3.5,
       "y": 6,
       "label": 0,
       "score": -0.7500000012679071,
       "signed": 0.7500000012679071,
       "hinge": 0.2499999987320929,
       "prediction": 0,
       "distance": 1.5000000057961822
      },
      {
       "id": 106,
       "x": 2,
       "y": 1.5,
       "label": 0,
       "score": -1.4999999898566352,
       "signed": 1.4999999898566352,
       "hinge": 0,
       "prediction": 0,
       "distance": 2.9999999862340063
      },
      {
       "id": 107,
       "x": 6.5,
       "y": 4,
       "label": 1,
       "score": 0.7499999998188751,
       "signed": 0.7499999998188751,
       "hinge": 0.2500000001811249,
       "prediction": 1,
       "distance": 1.5000000028981182
      },
      {
       "id": 108,
       "x": 7.2,
       "y": 6,
       "label": 1,
       "score": 1.0999999947109727,
       "signed": 1.0999999947109727,
       "hinge": 0,
       "prediction": 1,
       "distance": 2.1999999942038184
      },
      {
       "id": 109,
       "x": 8,
       "y": 8,
       "label": 1,
       "score": 1.4999999894943907,
       "signed": 1.4999999894943907,
       "hinge": 0,
       "prediction": 1,
       "distance": 2.9999999855095174
      },
      {
       "id": 110,
       "x": 9.2,
       "y": 3,
       "label": 1,
       "score": 2.099999999058119,
       "signed": 2.099999999058119,
       "hinge": 0,
       "prediction": 1,
       "distance": 4.200000007245268
      },
      {
       "id": 111,
       "x": 7.5,
       "y": 1.5,
       "label": 1,
       "score": 1.2500000041660235,
       "signed": 1.2500000041660235,
       "hinge": 0,
       "prediction": 1,
       "distance": 2.5000000137659937
      },
      {
       "id": 112,
       "x": 6.8,
       "y": 8.5,
       "label": 1,
       "score": 0.8999999897117501,
       "signed": 0.8999999897117501,
       "hinge": 0.1000000102882499,
       "prediction": 1,
       "distance": 1.7999999833359417
      }
     ]
    }
   }
  ],
  "rings": [
   {
    "kernel": "linear",
    "model": {
     "kernel": "linear",
     "C": 1,
     "gamma": 0.3,
     "coef": [
      0.06139124741443602,
      0.41290416149669085
     ],
     "b": -2.769818305969237,
     "support": [
      0,
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      11,
      12,
      13,
      14,
      15,
      16,
      17,
      18,
      19,
      20,
      21,
      22,
      23
     ],
     "vectors": [
      [
       6.286296596948756,
       5
      ],
      [
       6.094674666823421,
       5.782391598088033
      ],
      [
       5.65368092075592,
       5.854934029770193
      ],
      [
       4.9183848681147895,
       6.08330194493163
      ],
      [
       4.289795718533061,
       6.151708102749325
      ],
      [
       3.9760153187818936,
       5.758283210668374
      ],
      [
       3.9799190966318503,
       4.874224400156561
      ],
      [
       3.958785128467153,
       4.465940874831292
      ],
      [
       4.243688553857268,
       3.845855331331277
      ],
      [
       5.14748827433689,
       3.8257695591604617
      ],
      [
       5.4117005758313335,
       4.061985066632526
      ],
      [
       6.106145166185955,
       4.392897248300587
      ],
      [
       8.335767986390925,
       6.298392730654989
      ],
      [
       7.445375524139193,
       7.347083083041955
      ],
      [
       6.086615200911292,
       8.034471669484562
      ],
      [
       3.6807292918615673,
       8.194369438163738
      ],
      [
       2.7202992262564654,
       7.737442879930433
      ],
      [
       1.8179263527820004,
       5.882108006170885
      ],
      [
       1.9512539772295767,
       3.8375492109570053
      ],
      [
       2.2032735614489347,
       2.840763656645209
      ],
      [
       4.325392911111454,
       1.562759644994867
      ],
      [
       5.954819692405751,
       1.9036374205146305
      ],
      [
       7.066976067025189,
       2.378509211594143
      ],
      [
       8.539536341120384,
       4.493108575964538
      ]
     ],
     "dual": [
      -1,
      -1,
      -1,
      -1,
      -1,
      -1,
      -1,
      -1,
      -1,
      -1,
      -1,
      -1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1
     ],
     "trainCorrect": 15,
     "validCorrect": 9,
     "hinge": 23.82574126815974,
     "width": 4.791072260617421
    },
    "training": {
     "n": 24,
     "correct": 15,
     "accuracy": 0.625,
     "rows": [
      {
       "id": 201,
       "x": 6.286296596948756,
       "y": 5,
       "label": 0,
       "score": -0.31937390878197425,
       "signed": 0.31937390878197425,
       "hinge": 0.6806260912180258,
       "prediction": 0,
       "distance": 0.7650717375651376
      },
      {
       "id": 202,
       "x": 6.094674666823421,
       "y": 5.782391598088033,
       "label": 0,
       "score": -0.008085071333735261,
       "signed": 0.008085071333735261,
       "hinge": 0.9919149286662647,
       "prediction": 0,
       "distance": 0.01936808049608605
      },
      {
       "id": 203,
       "x": 5.65368092075592,
       "y": 5.854934029770193,
       "label": 0,
       "score": -0.005205155580131571,
       "signed": 0.005205155580131571,
       "hinge": 0.9947948444198684,
       "prediction": 0,
       "distance": 0.012469138256083173
      },
      {
       "id": 204,
       "x": 4.9183848681147895,
       "y": 6.08330194493163,
       "label": 0,
       "score": 0.0439481650518001,
       "signed": -0.0439481650518001,
       "hinge": 1.0439481650518,
       "prediction": 1,
       "distance": 0.10527941724235772
      },
      {
       "id": 205,
       "x": 4.289795718533061,
       "y": 6.151708102749325,
       "label": 0,
       "score": 0.03360348028272364,
       "signed": -0.03360348028272364,
       "hinge": 1.0336034802827236,
       "prediction": 1,
       "distance": 0.08049835112138083
      },
      {
       "id": 206,
       "x": 3.9760153187818936,
       "y": 5.758283210668374,
       "label": 0,
       "score": -0.1481066650488123,
       "signed": 0.1481066650488123,
       "hinge": 0.8518933349511877,
       "prediction": 0,
       "distance": 0.35479486726396015
      },
      {
       "id": 207,
       "x": 3.9799190966318503,
       "y": 4.874224400156561,
       "label": 0,
       "score": -0.5128985691251167,
       "signed": 0.5128985691251167,
       "hinge": 0.48710143087488333,
       "prediction": 0,
       "distance": 1.2286670535228565
      },
      {
       "id": 208,
       "x": 3.958785128467153,
       "y": 4.465940874831292,
       "label": 0,
       "score": -0.6827779764709074,
       "signed": 0.6827779764709074,
       "hinge": 0.31722202352909257,
       "prediction": 0,
       "distance": 1.6356193116151292
      },
      {
       "id": 209,
       "x": 4.243688553857268,
       "y": 3.845855331331277,
       "label": 0,
       "score": -0.9213233011886561,
       "signed": 0.9213233011886561,
       "hinge": 0.07867669881134387,
       "prediction": 0,
       "distance": 2.2070632556927197
      },
      {
       "id": 210,
       "x": 5.14748827433689,
       "y": 3.8257695591604617,
       "label": 0,
       "score": -0.8741314078517977,
       "signed": 0.8741314078517977,
       "hinge": 0.12586859214820234,
       "prediction": 0,
       "distance": 2.0940133701466004
      },
      {
       "id": 211,
       "x": 5.4117005758313335,
       "y": 4.061985066632526,
       "label": 0,
       "score": -0.7603767190355466,
       "signed": 0.7603767190355466,
       "hinge": 0.2396232809644534,
       "prediction": 0,
       "distance": 1.8215099030952469
      },
      {
       "id": 212,
       "x": 6.106145166185955,
       "y": 4.392897248300587,
       "label": 0,
       "score": -0.5811088824727784,
       "signed": 0.5811088824727784,
       "hinge": 0.41889111752722163,
       "prediction": 0,
       "distance": 1.3920673236068586
      },
      {
       "id": 213,
       "x": 8.335767986390925,
       "y": 6.298392730654989,
       "label": 1,
       "score": 0.3425574581005746,
       "signed": 0.3425574581005746,
       "hinge": 0.6574425418994254,
       "prediction": 1,
       "distance": 0.8206087675866386
      },
      {
       "id": 214,
       "x": 7.445375524139193,
       "y": 7.347083083041955,
       "label": 1,
       "score": 0.7209037647765393,
       "signed": 0.7209037647765393,
       "hinge": 0.2790962352234607,
       "prediction": 1,
       "distance": 1.7269510149977716
      },
      {
       "id": 215,
       "x": 6.086615200911292,
       "y": 8.034471669484562,
       "label": 1,
       "score": 0.9213133815038166,
       "signed": 0.9213133815038166,
       "hinge": 0.07868661849618341,
       "prediction": 1,
       "distance": 2.2070394927292853
      },
      {
       "id": 216,
       "x": 3.6807292918615673,
       "y": 8.194369438163738,
       "label": 1,
       "score": 0.8396354985121062,
       "signed": 0.8396354985121062,
       "hinge": 0.16036450148789383,
       "prediction": 1,
       "distance": 2.0113771729755157
      },
      {
       "id": 217,
       "x": 2.7202992262564654,
       "y": 7.737442879930433,
       "label": 1,
       "score": 0.5920066213373887,
       "signed": 0.5920066213373887,
       "hinge": 0.4079933786626113,
       "prediction": 1,
       "distance": 1.4181732507957021
      },
      {
       "id": 218,
       "x": 1.8179263527820004,
       "y": 5.882108006170885,
       "label": 1,
       "score": -0.22946666534341276,
       "signed": -0.22946666534341276,
       "hinge": 1.2294666653434128,
       "prediction": 0,
       "distance": 0.5496956875316028
      },
      {
       "id": 219,
       "x": 1.9512539772295767,
       "y": 3.8375492109570053,
       "label": 1,
       "score": -1.065488351132244,
       "signed": -1.065488351132244,
       "hinge": 2.065488351132244,
       "prediction": 0,
       "distance": 2.552415841560344
      },
      {
       "id": 220,
       "x": 2.2032735614489347,
       "y": 2.840763656645209,
       "label": 1,
       "score": -1.4615934579792764,
       "signed": -1.4615934579792764,
       "hinge": 2.4615934579792764,
       "prediction": 0,
       "distance": 3.5012999364122024
      },
      {
       "id": 221,
       "x": 4.325392911111454,
       "y": 1.562759644994867,
       "label": 1,
       "score": -1.8590070787610742,
       "signed": -1.8590070787610742,
       "hinge": 2.859007078761074,
       "prediction": 0,
       "distance": 4.453318623671803
      },
      {
       "id": 222,
       "x": 5.954819692405751,
       "y": 1.9036374205146305,
       "label": 1,
       "score": -1.6182246840130827,
       "signed": -1.6182246840130827,
       "hinge": 2.6182246840130827,
       "prediction": 0,
       "distance": 3.8765156975107358
      },
      {
       "id": 223,
       "x": 7.066976067025189,
       "y": 2.378509211594143,
       "label": 1,
       "score": -1.3538714781411607,
       "signed": -1.3538714781411607,
       "hinge": 2.3538714781411607,
       "prediction": 0,
       "distance": 3.2432480416816096
      },
      {
       "id": 224,
       "x": 8.539536341120384,
       "y": 4.493108575964538,
       "label": 1,
       "score": -0.39034228857471964,
       "signed": -0.39034228857471964,
       "hinge": 1.3903422885747196,
       "prediction": 0,
       "distance": 0.9350790554681297
      }
     ]
    },
    "validation": {
     "n": 16,
     "correct": 9,
     "accuracy": 0.5625,
     "rows": [
      {
       "id": 301,
       "x": 6.2507561195828645,
       "y": 5.300279977101315,
       "label": 0,
       "score": -0.19756893086190708,
       "signed": 0.19756893086190708,
       "hinge": 0.8024310691380929,
       "prediction": 0,
       "distance": 0.473283512106162
      },
      {
       "id": 302,
       "x": 5.588693825020738,
       "y": 6.2099127321117695,
       "label": 0,
       "score": 0.13737738898637675,
       "signed": -0.13737738898637675,
       "hinge": 1.1373773889863767,
       "prediction": 1,
       "distance": 0.3290924988043394
      },
      {
       "id": 303,
       "x": 4.885665635427446,
       "y": 6.070111486947598,
       "label": 0,
       "score": 0.03649309554902658,
       "signed": -0.03649309554902658,
       "hinge": 1.0364930955490266,
       "prediction": 1,
       "distance": 0.08742052889450115
      },
      {
       "id": 304,
       "x": 4.033689462359262,
       "y": 5.496435371916386,
       "label": 0,
       "score": -0.25268403973064846,
       "signed": 0.25268403973064846,
       "hinge": 0.7473159602693515,
       "prediction": 0,
       "distance": 0.60531374672713
      },
      {
       "id": 305,
       "x": 3.694010628465309,
       "y": 4.646144892942265,
       "label": 0,
       "score": -0.6246258243131084,
       "signed": 0.6246258243131084,
       "hinge": 0.3753741756868916,
       "prediction": 0,
       "distance": 1.4963137300659122
      },
      {
       "id": 306,
       "x": 4.215171839981076,
       "y": 3.996215753165954,
       "label": 0,
       "score": -0.8609895339257401,
       "signed": 0.8609895339257401,
       "hinge": 0.13901046607425993,
       "prediction": 0,
       "distance": 2.0625315363367673
      },
      {
       "id": 307,
       "x": 5.3604335676569725,
       "y": 4.037465743862368,
       "label": 0,
       "score": -0.7736481950274556,
       "signed": 0.7736481950274556,
       "hinge": 0.22635180497254437,
       "prediction": 0,
       "distance": 1.8533022033363895
      },
      {
       "id": 308,
       "x": 5.96616509563602,
       "y": 4.339793543009636,
       "label": 0,
       "score": -0.6116291745225269,
       "signed": 0.6116291745225269,
       "hinge": 0.38837082547747315,
       "prediction": 0,
       "distance": 1.4651797859196047
      },
      {
       "id": 309,
       "x": 7.6489053588412,
       "y": 7.407586372687522,
       "label": 1,
       "score": 0.7583807752938436,
       "signed": 0.7583807752938436,
       "hinge": 0.24161922470615638,
       "prediction": 1,
       "distance": 1.8167285477479338
      },
      {
       "id": 310,
       "x": 5.59876953453994,
       "y": 8.336185770796881,
       "label": 1,
       "score": 1.015942935513643,
       "signed": 1.015942935513643,
       "hinge": 0,
       "prediction": 1,
       "distance": 2.433728008354824
      },
      {
       "id": 311,
       "x": 3.3256017000626725,
       "y": 7.7541135127156435,
       "label": 1,
       "score": 0.6360502689191927,
       "signed": 0.6360502689191927,
       "hinge": 0.3639497310808073,
       "prediction": 1,
       "distance": 1.5236813998884975
      },
      {
       "id": 312,
       "x": 1.5452025705967096,
       "y": 5.094053339201846,
       "label": 1,
       "score": -0.5716005700097555,
       "signed": -0.5716005700097555,
       "hinge": 1.5716005700097555,
       "prediction": 0,
       "distance": 1.3692898175634227
      },
      {
       "id": 313,
       "x": 1.9396358134551654,
       "y": 3.1765965382279036,
       "label": 1,
       "score": -1.3391117138212265,
       "signed": -1.3391117138212265,
       "hinge": 2.3391117138212265,
       "prediction": 0,
       "distance": 3.207890492978366
      },
      {
       "id": 314,
       "x": 4.455341542131597,
       "y": 1.7431526908461845,
       "label": 1,
       "score": -1.7765443308658768,
       "signed": -1.7765443308658768,
       "hinge": 2.776544330865877,
       "prediction": 0,
       "distance": 4.2557761316843195
      },
      {
       "id": 315,
       "x": 7.1778141642813935,
       "y": 2.570335493496995,
       "label": 1,
       "score": -1.2678611190074347,
       "signed": -1.2678611190074347,
       "hinge": 2.267861119007435,
       "prediction": 0,
       "distance": 3.0372071187959415
      },
      {
       "id": 316,
       "x": 8.390733451922813,
       "y": 4.006568061432341,
       "label": 1,
       "score": -0.6003720867485156,
       "signed": -0.6003720867485156,
       "hinge": 1.6003720867485156,
       "prediction": 0,
       "distance": 1.4382130254349044
      }
     ]
    }
   },
   {
    "kernel": "rbf",
    "model": {
     "kernel": "rbf",
     "C": 1,
     "gamma": 0.3,
     "coef": null,
     "b": 0.6428594116179721,
     "support": [
      1,
      4,
      5,
      7,
      8,
      9,
      11,
      12,
      13,
      14,
      15,
      16,
      17,
      18,
      19,
      20,
      21,
      22,
      23
     ],
     "vectors": [
      [
       6.094674666823421,
       5.782391598088033
      ],
      [
       4.289795718533061,
       6.151708102749325
      ],
      [
       3.9760153187818936,
       5.758283210668374
      ],
      [
       3.958785128467153,
       4.465940874831292
      ],
      [
       4.243688553857268,
       3.845855331331277
      ],
      [
       5.14748827433689,
       3.8257695591604617
      ],
      [
       6.106145166185955,
       4.392897248300587
      ],
      [
       8.335767986390925,
       6.298392730654989
      ],
      [
       7.445375524139193,
       7.347083083041955
      ],
      [
       6.086615200911292,
       8.034471669484562
      ],
      [
       3.6807292918615673,
       8.194369438163738
      ],
      [
       2.7202992262564654,
       7.737442879930433
      ],
      [
       1.8179263527820004,
       5.882108006170885
      ],
      [
       1.9512539772295767,
       3.8375492109570053
      ],
      [
       2.2032735614489347,
       2.840763656645209
      ],
      [
       4.325392911111454,
       1.562759644994867
      ],
      [
       5.954819692405751,
       1.9036374205146305
      ],
      [
       7.066976067025189,
       2.378509211594143
      ],
      [
       8.539536341120384,
       4.493108575964538
      ]
     ],
     "dual": [
      -0.9315303262799307,
      -1,
      -0.26592858404934455,
      -0.06493151572534689,
      -1,
      -0.09627628055620528,
      -0.7804656566604545,
      0.2678896085743231,
      0.26224964089501435,
      0.4856032897814016,
      0.4281460998114273,
      0.19930849740368653,
      0.45737086058749765,
      0.28858445436365293,
      0.2982313798213653,
      0.44437174439210275,
      0.18845930107471992,
      0.4032730989028815,
      0.41564438766320944
     ],
     "trainCorrect": 24,
     "validCorrect": 16,
     "hinge": 0.16665019462819275,
     "width": null
    },
    "training": {
     "n": 24,
     "correct": 24,
     "accuracy": 1,
     "rows": [
      {
       "id": 201,
       "x": 6.286296596948756,
       "y": 5,
       "label": 0,
       "score": -1.055053995101538,
       "signed": 1.055053995101538,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 202,
       "x": 6.094674666823421,
       "y": 5.782391598088033,
       "label": 0,
       "score": -1.0000000006014285,
       "signed": 1.0000000006014285,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 203,
       "x": 5.65368092075592,
       "y": 5.854934029770193,
       "label": 0,
       "score": -1.2401863118229566,
       "signed": 1.2401863118229566,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 204,
       "x": 4.9183848681147895,
       "y": 6.08330194493163,
       "label": 0,
       "score": -1.2296630196872929,
       "signed": 1.2296630196872929,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 205,
       "x": 4.289795718533061,
       "y": 6.151708102749325,
       "label": 0,
       "score": -0.9827065355602179,
       "signed": 0.9827065355602179,
       "hinge": 0.01729346443978208,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 206,
       "x": 3.9760153187818936,
       "y": 5.758283210668374,
       "label": 0,
       "score": -1.0000000169876646,
       "signed": 1.0000000169876646,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 207,
       "x": 3.9799190966318503,
       "y": 4.874224400156561,
       "label": 0,
       "score": -1.1258989071846484,
       "signed": 1.1258989071846484,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 208,
       "x": 3.958785128467153,
       "y": 4.465940874831292,
       "label": 0,
       "score": -1.000000023932583,
       "signed": 1.000000023932583,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 209,
       "x": 4.243688553857268,
       "y": 3.845855331331277,
       "label": 0,
       "score": -0.8506432851486778,
       "signed": 0.8506432851486778,
       "hinge": 0.14935671485132218,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 210,
       "x": 5.14748827433689,
       "y": 3.8257695591604617,
       "label": 0,
       "score": -1.0000000133610396,
       "signed": 1.0000000133610396,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 211,
       "x": 5.4117005758313335,
       "y": 4.061985066632526,
       "label": 0,
       "score": -1.1498173713626891,
       "signed": 1.1498173713626891,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 212,
       "x": 6.106145166185955,
       "y": 4.392897248300587,
       "label": 0,
       "score": -1.0000000216476013,
       "signed": 1.0000000216476013,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 213,
       "x": 8.335767986390925,
       "y": 6.298392730654989,
       "label": 1,
       "score": 0.9999999915524791,
       "signed": 0.9999999915524791,
       "hinge": 8.447520905008332e-9,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 214,
       "x": 7.445375524139193,
       "y": 7.347083083041955,
       "label": 1,
       "score": 1.0000000076979696,
       "signed": 1.0000000076979696,
       "hinge": 0,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 215,
       "x": 6.086615200911292,
       "y": 8.034471669484562,
       "label": 1,
       "score": 1.0000000125125537,
       "signed": 1.0000000125125537,
       "hinge": 0,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 216,
       "x": 3.6807292918615673,
       "y": 8.194369438163738,
       "label": 1,
       "score": 0.9999999998192984,
       "signed": 0.9999999998192984,
       "hinge": 1.8070156482252742e-10,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 217,
       "x": 2.7202992262564654,
       "y": 7.737442879930433,
       "label": 1,
       "score": 1.0000000022235052,
       "signed": 1.0000000022235052,
       "hinge": 0,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 218,
       "x": 1.8179263527820004,
       "y": 5.882108006170885,
       "label": 1,
       "score": 1.0000000020756674,
       "signed": 1.0000000020756674,
       "hinge": 0,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 219,
       "x": 1.9512539772295767,
       "y": 3.8375492109570053,
       "label": 1,
       "score": 1.0000000099549051,
       "signed": 1.0000000099549051,
       "hinge": 0,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 220,
       "x": 2.2032735614489347,
       "y": 2.840763656645209,
       "label": 1,
       "score": 1.000000008662487,
       "signed": 1.000000008662487,
       "hinge": 0,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 221,
       "x": 4.325392911111454,
       "y": 1.562759644994867,
       "label": 1,
       "score": 1.0000000055627232,
       "signed": 1.0000000055627232,
       "hinge": 0,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 222,
       "x": 5.954819692405751,
       "y": 1.9036374205146305,
       "label": 1,
       "score": 0.9999999932911334,
       "signed": 0.9999999932911334,
       "hinge": 6.708866573390537e-9,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 223,
       "x": 7.066976067025189,
       "y": 2.378509211594143,
       "label": 1,
       "score": 1.0000000068593606,
       "signed": 1.0000000068593606,
       "hinge": 0,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 224,
       "x": 8.539536341120384,
       "y": 4.493108575964538,
       "label": 1,
       "score": 1.00000000698143,
       "signed": 1.00000000698143,
       "hinge": 0,
       "prediction": 1,
       "distance": null
      }
     ]
    },
    "validation": {
     "n": 16,
     "correct": 16,
     "accuracy": 1,
     "rows": [
      {
       "id": 301,
       "x": 6.2507561195828645,
       "y": 5.300279977101315,
       "label": 0,
       "score": -1.0703281497416877,
       "signed": 1.0703281497416877,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 302,
       "x": 5.588693825020738,
       "y": 6.2099127321117695,
       "label": 0,
       "score": -0.9616835061668952,
       "signed": 0.9616835061668952,
       "hinge": 0.03831649383310476,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 303,
       "x": 4.885665635427446,
       "y": 6.070111486947598,
       "label": 0,
       "score": -1.2390853618419677,
       "signed": 1.2390853618419677,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 304,
       "x": 4.033689462359262,
       "y": 5.496435371916386,
       "label": 0,
       "score": -1.1427966558065934,
       "signed": 1.1427966558065934,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 305,
       "x": 3.694010628465309,
       "y": 4.646144892942265,
       "label": 0,
       "score": -0.7904850237881701,
       "signed": 0.7904850237881701,
       "hinge": 0.2095149762118299,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 306,
       "x": 4.215171839981076,
       "y": 3.996215753165954,
       "label": 0,
       "score": -0.9453061136208264,
       "signed": 0.9453061136208264,
       "hinge": 0.054693886379173606,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 307,
       "x": 5.3604335676569725,
       "y": 4.037465743862368,
       "label": 0,
       "score": -1.145145054090875,
       "signed": 1.145145054090875,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 308,
       "x": 5.96616509563602,
       "y": 4.339793543009636,
       "label": 0,
       "score": -1.0715204858135108,
       "signed": 1.0715204858135108,
       "hinge": 0,
       "prediction": 0,
       "distance": null
      },
      {
       "id": 309,
       "x": 7.6489053588412,
       "y": 7.407586372687522,
       "label": 1,
       "score": 1.0454112939694375,
       "signed": 1.0454112939694375,
       "hinge": 0,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 310,
       "x": 5.59876953453994,
       "y": 8.336185770796881,
       "label": 1,
       "score": 1.0284010907152392,
       "signed": 1.0284010907152392,
       "hinge": 0,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 311,
       "x": 3.3256017000626725,
       "y": 7.7541135127156435,
       "label": 1,
       "score": 0.8794474182394743,
       "signed": 0.8794474182394743,
       "hinge": 0.12055258176052575,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 312,
       "x": 1.5452025705967096,
       "y": 5.094053339201846,
       "label": 1,
       "score": 1.066774187966512,
       "signed": 1.066774187966512,
       "hinge": 0,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 313,
       "x": 1.9396358134551654,
       "y": 3.1765965382279036,
       "label": 1,
       "score": 1.0468462367042273,
       "signed": 1.0468462367042273,
       "hinge": 0,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 314,
       "x": 4.455341542131597,
       "y": 1.7431526908461845,
       "label": 1,
       "score": 0.9388907437814179,
       "signed": 0.9388907437814179,
       "hinge": 0.0611092562185821,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 315,
       "x": 7.1778141642813935,
       "y": 2.570335493496995,
       "label": 1,
       "score": 0.9550727161133605,
       "signed": 0.9550727161133605,
       "hinge": 0.04492728388663947,
       "prediction": 1,
       "distance": null
      },
      {
       "id": 316,
       "x": 8.390733451922813,
       "y": 4.006568061432341,
       "label": 1,
       "score": 0.9650649182210114,
       "signed": 0.9650649182210114,
       "hinge": 0.03493508177898863,
       "prediction": 1,
       "distance": null
      }
     ]
    }
   }
  ]
 },
 "reflection": {
  "question": "第1题 · 分数怎样换成距离：分界f(x)=0.5x₁−2.5，w=(0.5,0)。苹果点(3,3)、橙子点(7,5)。请算两点的分数、各到分界的垂直距离，以及在边缘f=−1和f=+1的尺度约定下通道总宽。为什么f的数值本身不是距离，也不是概率？",
  "application": "第2题 · 有损失就是分错吗：用m=yf、ℓ=max(0,1−m)，分别判断m=0.5与m=−0.5的样本是否分对、铰链损失多少。C增大主要是在加重哪项代价？它是学习率吗，是否保证训练全部分对？比较不同C时，为什么应看同一份验证，而不直接比各自目标J的大小？",
  "reason": "第3题 · 圆环怎样换一种描述：两点(6,5)、(8,5)，以(5,5)为中心。请算r²=(x₁−5)²+(x₂−5)²，并用r²≤6判内圈、否则判外圈。为什么这种规则回到原图是一条圆形分界？本课RBF核是否只是额外增加r²这一列？请用“与支持样本的相似度”说明，且解释为什么本例RBF验证全对不能保证任何数据都该选RBF。"
 },
 "number": 15,
 "title": "支持向量机：找到更宽的间隔"
}));
