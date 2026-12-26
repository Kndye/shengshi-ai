'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNBatchesContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "number": 7,
 "title": "看一条就更新，还是看一批再更新？",
 "series": "神经网络与生成",
 "chapters": [
  {
   "short": "记录意见不同",
   "title": "一条记录的方向，代表全部记录吗？",
   "duration": "6分钟",
   "html": "<p class=\"ml-lead\">第6课用一条记录求梯度、更新一次。现在让同一个2→3→1网络学习6条记录：不同记录可能要求同一参数往不同方向走。</p><p>继续使用前课全部13个初始参数，输入是0～10的干燥、炎热模拟评分。下面y=1表示需要浇水，y=0表示不需要。<b>答案是课堂人为编制的教学标签，不是网络自己生成，也不是现实浇水标准。</b></p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">记录</th><th scope=\"col\">干燥x₁</th><th scope=\"col\">炎热x₂</th><th scope=\"col\">答案y</th></tr></thead><tbody><tr><td>1</td><td>6</td><td>4</td><td>1</td></tr><tr><td>2</td><td>2</td><td>4</td><td>0</td></tr><tr><td>3</td><td>8</td><td>3</td><td>1</td></tr><tr><td>4</td><td>1</td><td>7</td><td>0</td></tr><tr><td>5</td><td>7</td><td>2</td><td>1</td></tr><tr><td>6</td><td>3</td><td>6</td><td>0</td></tr></tbody></table></div><p>先看前两条对同一个输出偏置c的梯度。第6课已推导∂L/∂c=p−y；两条都先用同一套初始参数计算：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">记录</th><th scope=\"col\">旧预测需要的概率p</th><th scope=\"col\">答案y</th><th scope=\"col\">c的梯度p−y</th><th scope=\"col\">负梯度更新方向</th></tr></thead><tbody><tr><td>1：(6,4)</td><td>0.731059</td><td>1</td><td>−0.268941</td><td>增大c</td></tr><tr><td>2：(2,4)</td><td>0.880797</td><td>0</td><td>＋0.880797</td><td>减小c</td></tr></tbody></table></div><p>第一条希望提高“需要”的概率，第二条希望降低。网络需要兼顾它们，不能只听一条记录。这里p较高并不说明标签有问题，而是当前人为参数还没有学好这些教学记录。</p>"
  },
  {
   "short": "平均梯度",
   "title": "一批记录的梯度，为什么要求平均？",
   "duration": "11分钟",
   "html": "<p class=\"ml-lead\">优化什么损失，就对什么损失求导。第5课定义整批平均损失，两条记录时是：</p><div class=\"ml-math\" data-tex=\"J(\\theta)=\\frac{L_1(\\theta)+L_2(\\theta)}2\"></div><p>θ代表任意一项权重或偏置。求导时，常数1/2保留，和的导数等于导数之和：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\frac{\\partial J}{\\partial\\theta}&amp;=\\frac{\\partial}{\\partial\\theta}\\left[\\frac12L_1+\\frac12L_2\\right]\\\\&amp;=\\frac12\\frac{\\partial L_1}{\\partial\\theta}+\\frac12\\frac{\\partial L_2}{\\partial\\theta}\\\\&amp;=\\frac12\\left(\\frac{\\partial L_1}{\\partial\\theta}+\\frac{\\partial L_2}{\\partial\\theta}\\right)\\end{aligned}\"></div><p>所以，<b>平均损失的梯度＝各条损失梯度的平均</b>。把刚才两条对c的梯度代进去：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}g_c&amp;=\\frac{(-0.268941)+0.880797}{2}\\approx0.305928\\\\c_{\\rm new}&amp;=c_{\\rm old}-\\alpha g_c\\\\&amp;=-1-0.01\\times0.305928\\approx-1.003059\\end{aligned}\"></div><p>两项意见相反，但大小不同，不能只按正负“投票”。每项梯度都保留数值大小。每个权重和偏置各算自己的平均，不是把13种参数的梯度混在一起。</p><div id=\"nns7MeanVisual\"></div><p><b>同一批内的各条梯度必须基于同一套当前参数。</b>先累加、除以实际条数，再同时更新全部13个参数；不能批次内算一条就偷偷改参数，再把不同状态的梯度当成一次整批梯度。</p><details class=\"nns7-derivation\"><summary>推广到任意批次，为什么不能总除以设定的批大小？（选学）</summary><div class=\"ml-math\" data-tex=\"J_{\\mathcal B}(\\theta)=\\frac1{|\\mathcal B|}\\sum_{i\\in\\mathcal B}L_i(\\theta),\\qquad \\nabla_\\theta J_{\\mathcal B}=\\frac1{|\\mathcal B|}\\sum_{i\\in\\mathcal B}\\nabla_\\theta L_i\"></div><p>𝓑是当前取出的记录集合，|𝓑|是实际条数。若设定每批2条，但最后只剩1条，最后那批就除以1。直接求和也可以定义另一种目标，但梯度是平均的|𝓑|倍；固定同一学习率时，更新幅度也会改变。本课统一按实际条数求平均。</p></details>"
  },
  {
   "short": "一轮与一次更新",
   "title": "区别在什么时候更新，不在网络有几个",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">三种方法都训练同一个网络，区别是每次拿多少条记录算平均梯度，再更新一次。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">方法</th><th scope=\"col\">每次看几条</th><th scope=\"col\">6条完整经过一遍，更新几次</th></tr></thead><tbody><tr><td>逐条更新</td><td>1条</td><td>6次</td></tr><tr><td>小批量更新</td><td>2条</td><td>3次</td></tr><tr><td>整批更新</td><td>6条</td><td>1次</td></tr></tbody></table></div><p><b>一轮（epoch）</b>：全部训练记录经过一遍。<b>一次更新（step）</b>：用当前一批记录的平均梯度修改一次参数。批大小（batch size）是每次计划取出的记录数。</p><div class=\"ml-math\" data-tex=\"\\text{每轮更新次数}=\\left\\lceil\\frac{N}{B}\\right\\rceil,\\qquad \\text{总更新次数}=E\\left\\lceil\\frac{N}{B}\\right\\rceil\"></div><p>N是训练记录数，B是设定批大小，E是轮数；向上取整⌈ ⌉表示不足一批也算一次。这里按每轮每条恰好使用一次、保留最后不满批次来计数。</p><p>例如7条、每批2条，分成2＋2＋2＋1，一轮更新4次；训练3轮就更新12次。6条训练6轮时，逐条/每批2条/整批分别更新36/18/6次。<b>相同轮数不等于相同更新次数。</b></p><h3>“随机”两个字从哪里来？</h3><p>每次用一条记录的梯度更新，常称随机梯度下降（SGD）；实际训练常随机抽取记录，或每轮把记录顺序打乱后逐条使用。本课先固定顺序1～6方便复现，因此准确说是固定顺序的逐条更新演示。</p><p>打乱可以减少固定排列带来的顺序影响，但不能保证每次更好。<b>输入和答案必须一起打乱</b>，保持逐行对应。小批量常是计算开销与梯度波动之间的折中，没有一种方法在所有任务中都最好。</p><h3>逐条更新，为什么通常不等于整批更新？</h3><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\text{逐条：}\\quad \\theta_1&amp;=\\theta_0-\\alpha g_1(\\theta_0)\\\\ \\theta_2&amp;=\\theta_1-\\alpha g_2(\\theta_1)\\\\\\text{两条一批：}\\quad \\theta_{\\rm new}&amp;=\\theta_0-\\alpha\\frac{g_1(\\theta_0)+g_2(\\theta_0)}2\\end{aligned}\"></div><p>逐条更新的第二条使用已更新的θ₁，重新前向与反向；整批两条都使用θ₀，还要求平均。它们的更新次数和梯度计算位置不同，通常不会得到同一个新网络。</p>"
  },
  {
   "short": "看训练过程",
   "title": "同一份数据，观察什么时候更新",
   "duration": "11分钟",
   "html": "<p class=\"ml-lead\">先选每次看1条、2条或6条，再点“下一步”。每一批分成“算平均梯度”和“更新13个参数”两个动作；一轮结束后，再用当时的网络检查全部6条。</p><p>三种选择使用相同初始网络、固定顺序1～6、学习率0.01、共6轮，只改变批大小。曲线横轴是完成轮数，纵轴是<b>当轮结束时完整训练集的平均损失</b>，不是最后一批的损失。</p><div id=\"nns7TrainVisual\"></div><p>每轮的完整训练集检查只是计算损失，不更新参数，也没有新引入验证集。换批大小会回到共同起点，旧演示不接着训练。这里比较相同数据经过次数下的过程，不能称作相同更新次数或相同耗时的比较。</p><p>一条记录上走的方向未必让全部记录的损失立刻下降；整批梯度也仍需合适学习率。本课看到的是教学数据上的训练结果，新数据表现留待后面的课程检验。</p>"
  },
  {
   "short": "代码与作答",
   "title": "看懂短训练循环，再独立解释",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">主线代码三格共23行：放入数据→逐批训练→比较三种批大小。第6课的前向与反向计算整理为下面默认折叠的完整函数，已随本课提供，无需先运行上一课。</p><p>“按顺序运行本课代码”会先运行函数，再运行三格主线。函数也可展开查看、修改和单独运行；修改函数或数据后需要重跑依赖格。每次调用train都会重新创建相同初始网络，便于比较。</p><details class=\"nns7-derivation\" id=\"nns7Helper\"><summary>展开前向/反向函数（复用第6课，运行主线前自动执行）</summary><div data-nns7-code-slot=\"functions\"></div></details><div id=\"nns7PythonControls\"></div><div data-nns7-code-slot=\"data\"></div><div data-nns7-code-slot=\"train\"></div><div data-nns7-code-slot=\"compare\"></div><p>range(0,len(X),size)依次取每一批起点；切片X[start:start+size]会自然保留最后不足一批的数据，函数用len(x)除以实际条数。zip把四组参数与其梯度一一配对；参数更新前已算完整批的全部梯度。</p><p>客户端无需安装Python，全部运行资源随网站和便携版提供。代码输出来自实际执行，配图与代码互相独立。运行成功不等于理解，请用自己的话回答。</p><div id=\"nns7Reflection\"></div><section class=\"ml-finish\"><h3>带走讲义和你的回答</h3><p>完成三题后先点“保存这份说明”，再下载TXT交给老师。TXT只含学生信息、题目与已保存回答；Notebook保留全文公式、函数、主线代码、配图状态与实际输出。菜单往返保留，刷新清空，请及时下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-nns7-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-nns7-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "cells": [
  {
   "id": "functions",
   "chapter": 4,
   "title": "准备函数 · 前向与反向计算",
   "requires": [],
   "task": "函数已写好，主线会自动先运行本格；有兴趣可以展开核对第6课的链式法则。",
   "explain": "这里采用“每行一条记录”，X为N×2、W为3×2，z/h为N×3；b为3个数，v为3个数，c为标量，按列广播。ds先除以本批实际条数，各梯度再按行相加，就得到平均梯度；不是除两次。ReLU零点斜率约定0。完整函数19行，不计入主线23行。",
   "code": "import numpy as np\ndef initial():\n    return [np.array([[.5,.25],[-.5,.5],[.25,-.5]]),\n            np.array([-3.,2.,0.]), np.array([1.,1.,-1.]), np.array(-1.)]\ndef forward(params, x):\n    W, b, v, c = params\n    z = x @ W.T + b\n    h = np.maximum(0, z)\n    s = h @ v + c\n    p = np.exp(-np.logaddexp(0, -s))\n    return z, h, s, p\ndef batch_grad(params, x, y):\n    z, h, s, p = forward(params, x)\n    ds = (p - y) / len(x)\n    dz = (ds[:, None] * params[2]) * (z > 0)\n    return [dz.T @ x, dz.sum(axis=0), h.T @ ds, ds.sum()]\ndef full_loss(params, x, y):\n    _, _, s, _ = forward(params, x)\n    return (np.logaddexp(0, s) - y * s).mean()"
  },
  {
   "id": "data",
   "chapter": 4,
   "title": "① 放入6条输入和答案",
   "requires": [
    "functions"
   ],
   "task": "核对每行输入与答案对应，学习率0.01、6轮、固定记录顺序。",
   "explain": "X每行是一条记录，y是对应真实答案。这里与前课单样本列向量的摆法不同，函数说明了尺寸对应，不改变数学计算。",
   "code": "X = np.array([[6.,4.],[2.,4.],[8.,3.],[1.,7.],[7.,2.],[3.,6.]])\ny = np.array([1.,0.,1.,0.,1.,0.])\nalpha, epochs = .01, 6\nprint(\"记录数 / 学习率 / 轮数：\", len(X), alpha, epochs)"
  },
  {
   "id": "train",
   "chapter": 4,
   "title": "② 取一批、算平均梯度、再更新",
   "requires": [
    "data"
   ],
   "task": "读懂两层循环：外层过完整数据一轮，内层取一批更新一次。先执行定义，再用③调用。",
   "explain": "每次train从相同initial开始；所有grads先求完，随后才写入新params。history初值是训练前损失，每轮结束用当前网络重新算完整训练集损失。",
   "code": "def train(size):\n    params = initial()\n    history = [full_loss(params, X, y)]\n    updates = 0\n    for epoch in range(epochs):\n        for start in range(0, len(X), size):\n            x_batch, y_batch = X[start:start+size], y[start:start+size]\n            grads = batch_grad(params, x_batch, y_batch)\n            params = [p - alpha*g for p, g in zip(params, grads)]\n            updates += 1\n        history.append(full_loss(params, X, y))\n    return params, history, updates\nprint(\"训练函数已定义；在③调用时才开始训练。\")"
  },
  {
   "id": "compare",
   "chapter": 4,
   "title": "③ 从相同起点，比较三种批大小",
   "requires": [
    "train"
   ],
   "task": "核对6轮对应36、18、6次更新，以及每轮完整训练集平均损失。可改①轮数后顺序重跑。",
   "explain": "三次调用互相独立，不沿用上次训练的参数。np.round仅缩短打印小数，不改变计算精度；不把训练损失称作验证损失。",
   "code": "for size in [1, 2, 6]:\n    params, losses, updates = train(size)\n    print(\"每批\", size, \"条；更新\", updates, \"次\")\n    print(\"各轮完整训练集平均损失：\", np.round(losses, 6))\n    print(\"训练前 / 最后损失：\", round(losses[0], 6), round(losses[-1], 6))\nprint(\"相同轮数，更新次数不同；没有检查新数据。\")"
  }
 ],
 "reflection": {
  "question": "第1题 · 一轮不等于一次更新：有7条训练记录，每批2条，最后不足一批也保留。请写出一轮的分批方式、每轮更新次数、3轮总更新次数。最后一批梯度除以几？若改成每批1条或全部7条，3轮各更新几次？",
  "application": "第2题 · 平均梯度与参数更新：同一旧网络、同一输出偏置c=−1，两条记录的梯度分别为−0.268941与＋0.880797，学习率0.01。请计算平均梯度与新c，解释为什么是这个方向、为什么不是正负票数打平；若还要更新其他权重，应怎样汇总各自的梯度？",
  "reason": "第3题 · 怎样解释训练比较：逐条更新中，第二条的梯度为什么要用更新后的网络重新计算，而整批更新不能这样做？三种批大小都训练6轮，能否说更新次数与耗时相同？本课曲线为什么每轮重算全部训练记录的损失，而不直接画最后一批损失？训练损失更低是否保证新记录更好？"
 },
 "reference": {
  "source": "六条课堂模拟记录；第6课相同网络初值，固定顺序，平均交叉熵，纯梯度下降",
  "data": [
   [
    6,
    4,
    1
   ],
   [
    2,
    4,
    0
   ],
   [
    8,
    3,
    1
   ],
   [
    1,
    7,
    0
   ],
   [
    7,
    2,
    1
   ],
   [
    3,
    6,
    0
   ]
  ],
  "alpha": 0.01,
  "epochs": 6,
  "batch_sizes": [
   1,
   2,
   6
  ],
  "main_lines": 23,
  "helper_lines": 19
 }
}));
