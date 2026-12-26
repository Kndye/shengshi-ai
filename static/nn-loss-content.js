'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNLossContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "number": 5,
 "title": "网络怎样知道自己错了？",
 "series": "神经网络与生成",
 "chapters": [
  {
   "short": "预测与答案",
   "title": "网络给出预测，谁来告诉它答案？",
   "duration": "6分钟",
   "html": "<p class=\"ml-lead\">第4课把输入(6,4)送进2→3→1网络，得到分数s=1、“需要浇水”的模型概率约73.1%。网络算完了，但这个预测对不对？还需要真实答案。</p><p>现在为这一条记录补上<b>课堂模拟的已核实答案：需要浇水，记作y=1</b>；不需要则记作y=0。真实任务中，答案来自可靠的观察或标注，不能把模型自己的预测当成真实答案。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">量</th><th scope=\"col\">本条记录</th><th scope=\"col\">从哪里来</th></tr></thead><tbody><tr><td>真实答案y</td><td>1：需要浇水</td><td>记录中提供的答案</td></tr><tr><td>模型概率p</td><td>约0.731，即73.1%</td><td>网络计算；指“需要浇水”的概率</td></tr><tr><td>预测类别</td><td>1：需要浇水</td><td>按固定50%门槛判断，达到50%也判1</td></tr></tbody></table></div><p>本条记录判对了。接下来还要问：模型给真实答案的概率够高吗？这就需要损失。</p><p class=\"ml-note\">继续采用课堂模拟数据。前4课参数由人指定，本课也没有训练；加入真实答案，是为了学习怎样评价预测。真实使用前仍需要检查模型在新数据上的效果。</p>"
  },
  {
   "short": "为什么要损失",
   "title": "都判对了，为什么损失还不同？",
   "duration": "7分钟",
   "html": "<p class=\"ml-lead\">真实答案为“需要浇水”时，60%和90%都超过50%，都判为需要；但90%给真实答案的概率更高。只记“对或错”，看不出这个差别。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">真实答案</th><th scope=\"col\">预测“需要”的概率p</th><th scope=\"col\">给真实答案的概率q</th><th scope=\"col\">50%门槛判断</th></tr></thead><tbody><tr><td>1：需要</td><td>60%</td><td>60%</td><td>判对</td></tr><tr><td>1：需要</td><td>90%</td><td>90%</td><td>判对</td></tr><tr><td>0：不需要</td><td>90%</td><td>10%（1−90%）</td><td>判错，而且给真实答案的概率很低</td></tr></tbody></table></div><p><b>准确率</b>是“判对条数÷总条数”；<b>损失</b>是评价预测的一种数值，本课使用的损失还考虑模型给真实答案的概率。我们约定损失越小越好。</p><p>注意p始终表示“需要浇水”的概率。若真实答案是不需要，给真实答案的概率就是1−p，并不是p。</p><p>对本课的二分类概率输出，常用<b>二元交叉熵损失</b>。回归常用的MSE也属于损失，但任务不同，选择会不同；神经网络并非都用同一种损失。</p>"
  },
  {
   "short": "单条损失公式",
   "title": "从正确答案的概率，得到损失公式",
   "duration": "13分钟",
   "html": "<p class=\"ml-lead\">先把“给真实答案的概率”记作q。我们希望q大，同时希望损失小。一个常用选择是L=−ln(q)，叫负对数损失。ln读作“自然对数”，以e≈2.71828为底；例如ln(e)=1、ln(1)=0。</p><p>负对数是一个有用的选择，并不是仅凭“越小越好”就能唯一推导出来的函数。先看它怎样计算，再在折叠内容中解释为什么选它。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">给真实答案的概率q</th><th scope=\"col\">损失−ln(q)，近似值</th><th scope=\"col\">读懂变化</th></tr></thead><tbody><tr><td>0.9</td><td>0.1054</td><td>较支持真实答案</td></tr><tr><td>0.6</td><td>0.5108</td><td>支持程度较低</td></tr><tr><td>0.1</td><td>2.3026</td><td>给真实答案的概率很低，惩罚较大</td></tr></tbody></table></div><div class=\"ml-math\" data-tex=\"\\begin{aligned}y=1:\\quad &amp;q=p,\\qquad L=-\\ln p\\\\y=0:\\quad &amp;q=1-p,\\qquad L=-\\ln(1-p)\\end{aligned}\"></div><h3>两种情况，怎样写进同一个公式？</h3><p>y只能取0或1。用y选择第一项，用1−y选择第二项，便得到二元交叉熵：</p><div class=\"ml-math\" data-tex=\"L=-\\left[y\\ln p+(1-y)\\ln(1-p)\\right]\"></div><div class=\"ml-math\" data-tex=\"\\begin{aligned}y=1:\\quad L&amp;=-[1\\ln p+0\\ln(1-p)]=-\\ln p\\\\y=0:\\quad L&amp;=-[0\\ln p+1\\ln(1-p)]=-\\ln(1-p)\\end{aligned}\"></div><p>例如第4课的s=1、p=1/(1+e⁻¹)，本课补充的答案为y=1：</p><div class=\"ml-math\" data-tex=\"L=-\\ln\\!\\left(\\frac{1}{1+e^{-1}}\\right)=\\ln(1+e^{-1})\\approx0.3133\"></div><p>损失0.3133不是31.33%的错误率，也不是“还差26.9%”的另一种写法；它是按上述公式计算的评价值。</p><div id=\"nnl5LossVisual\"></div><details class=\"nnl5-derivation\"><summary>为什么选对数？从多条答案的概率一步步推导（选学）</summary><p>把参数记为θ。给定各条输入，若按模型把各条答案视为条件独立，第i条已观察到的答案，其概率可以合写为：</p><div class=\"ml-math\" data-tex=\"q_i=p_i^{y_i}(1-p_i)^{1-y_i}\"></div><p>yᵢ=1时只留下pᵢ，yᵢ=0时只留下1−pᵢ。所有已观察答案的联合概率写成乘积，作为这些参数的似然：</p><div class=\"ml-math\" data-tex=\"\\mathcal{P}(\\theta)=\\prod_{i=1}^{N}q_i\"></div><p>希望这个乘积大。对数严格递增，取ln不改变哪个参数更好；ln(ab)=ln(a)+ln(b)，把乘法变成加法。再加负号，就改为求小：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\max_\\theta\\mathcal{P}(\\theta)&amp;\\Longleftrightarrow\\max_\\theta\\sum_{i=1}^N\\ln q_i\\\\&amp;\\Longleftrightarrow\\min_\\theta\\sum_{i=1}^N[-\\ln q_i]\\\\-\\ln q_i&amp;=-[y_i\\ln p_i+(1-y_i)\\ln(1-p_i)]\\end{aligned}\"></div><p>记录数N固定时，再除以N不会改变最优参数的位置，就得到下一节的平均损失。似然不是准确率，也不是“模型正确的概率”。这里说明二元交叉熵的来源，并未实际优化参数。</p></details><details class=\"nnl5-derivation\"><summary>概率为0或1时，公式怎么办？（选学）</summary><p>主公式先在0&lt;p&lt;1内使用。若给真实答案的概率q=1，损失为0；q趋近0时，损失趋于正无穷。完全确信错误（q=0）的理论损失为正无穷，不能直接计算ln(0)。代码会把p限制在ε到1−ε（ε=10⁻¹²）之间，防止对0取对数；这是数值保护，不是改变真实答案，也不是训练。极端点的有限输出是近似，普通示例不受影响。</p></details>"
  },
  {
   "short": "整批平均损失",
   "title": "一条条算完，怎样评价整批记录？",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">训练时通常不只看一条。先逐行比较预测与真实答案，再把所有单条损失求平均。</p><div class=\"ml-math\" data-tex=\"L_i=-[y_i\\ln p_i+(1-y_i)\\ln(1-p_i)],\\qquad J=\\frac1N\\sum_{i=1}^N L_i\"></div><p>下标i是记录编号，N是记录总数；Lᵢ表示一条损失，J表示整批平均损失。四条记录时，就是J=(L₁+L₂+L₃+L₄)/4。</p><p>下面使用<b>另一组四条教学记录和预先给定的A/B两组预测概率</b>，方便手算；不是第4课网络运行或本课训练得到的结果。两方案用相同答案、相同50%门槛。</p><div id=\"nnl5BatchVisual\"></div><h3>损失降低，是否就一定能用好？</h3><p>本组A/B都判对4条，准确率同为100%，但平均损失不同。B也不是每一条损失都更小；比较整批要按相同记录汇总，不能只挑有利的一条。</p><p><b>训练数据的损失降低，说明更贴合这些训练答案；对新记录是否有效，要再用未参与训练的数据检查。</b>本课没有新数据检验，不能据此断言某方案在真实温室里更可靠。</p><p>损失把预测表现写成一个可优化的数。怎样知道每条权重、偏置该增还是该减？第6课再用梯度和反向传播回答，不能只凭总损失就猜出每个参数的调整方向。</p>"
  },
  {
   "short": "代码与作答",
   "title": "用短Python核对，再独立解释",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">三格共18行NumPy：放入四条记录 → 算A的逐条与平均损失 → 算B并比较。代码已写好，按顺序运行即可。</p><p>np.log是自然对数，np.clip把概率限制在安全区间；mean求平均。两次都采用相同答案、相同50%门槛；没有训练步骤。客户端无需安装Python，运行资源随网站和便携版提供。图与Python互相独立。</p><div id=\"nnl5PythonControls\"></div><div data-nnl5-code-slot=\"data\"></div><div data-nnl5-code-slot=\"loss\"></div><div data-nnl5-code-slot=\"compare\"></div><div id=\"nnl5Reflection\"></div><section class=\"ml-finish\"><h3>带走讲义和你的回答</h3><p>完成三题后点击“保存这份说明”，再下载TXT交给老师。TXT只含学生信息、题目和已保存回答；Notebook保留完整讲义、公式、配图状态、代码与实际输出。菜单往返保留，刷新清空，请及时下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-nnl5-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-nnl5-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 放入真实答案与两组预测概率",
   "requires": [],
   "task": "按行对应：y=1表示需要，y=0表示不需要；p始终表示“需要”的概率。",
   "explain": "np.array放入一列数；p_a、p_b是给定的教学预测，未训练。不要把预测类别当真实答案。",
   "code": "import numpy as np\ny = np.array([1, 0, 1, 0])\np_a = np.array([.6, .4, .8, .2])\np_b = np.array([.9, .1, .7, .3])\neps = 1e-12"
  },
  {
   "id": "loss",
   "chapter": 4,
   "title": "② 逐条计算A的损失，再求平均",
   "requires": [
    "data"
   ],
   "task": "核对A四条损失约为0.5108、0.5108、0.2231、0.2231；平均约0.3670。",
   "explain": "clip防止取ln(0)，不改变y；负号和两项乘法对应正文公式。zip将同一行的答案、概率、损失配对，round只为便于打印。",
   "code": "p = np.clip(p_a, eps, 1 - eps)\nloss_a = -(y * np.log(p) + (1 - y) * np.log(1 - p))\nfor i, (answer, prob, value) in enumerate(zip(y, p_a, loss_a), 1):\n    print(\"记录\", i, \"答案\", answer, \"概率\", prob, \"损失\", round(value, 4))\nprint(\"A平均损失：\", round(loss_a.mean(), 4))\nprint(\"A准确率：\", f\"{((p_a >= .5) == y).mean():.0%}\")"
  },
  {
   "id": "compare",
   "chapter": 4,
   "title": "③ 用相同记录，比较B与A",
   "requires": [
    "loss"
   ],
   "task": "核对B平均损失约0.2310、准确率100%。试改p_b某一项，观察逐条与整批变化。",
   "explain": "两方案同样使用50%门槛。loss_b - loss_a小于0表示该条B损失更小，大于0表示该条B损失更大；B的平均较小，并不表示每条都更好。",
   "code": "p = np.clip(p_b, eps, 1 - eps)\nloss_b = -(y * np.log(p) + (1 - y) * np.log(1 - p))\nprint(\"B逐条损失：\", np.round(loss_b, 4))\nprint(\"逐条B减A：\", np.round(loss_b - loss_a, 4))\nprint(\"B平均损失：\", round(loss_b.mean(), 4))\nprint(\"B准确率：\", f\"{((p_b >= .5) == y).mean():.0%}\")\nprint(\"这些结果只评价本组记录，不能证明新数据表现。\")"
  }
 ],
 "reflection": {
  "question": "第1题 · 判对不等于损失相同：真实答案y=1，两次预测“需要浇水”的概率分别为0.6和0.9。按50%门槛各判什么？分别代入公式求单条损失（可用计算器），解释为什么准确率分不出差别，损失却不同。若y改为0、p仍为0.9，应使用哪个概率计算损失？",
  "application": "第2题 · 从逐条走到整批：两条记录的真实答案依次为[1,0]，预测“需要”的概率依次为[0.8,0.7]。请写出每条给真实答案的概率、各自损失和平均损失J，算出50%门槛下的准确率。为什么不能两条都直接用−ln(p)？",
  "reason": "第3题 · 损失小，说明了什么：本课四条示例中，A/B准确率都为100%，B的平均损失较小，但第3、4条B的损失反而较大。你应怎样解释这个比较？这些给定概率是否表示网络已经训练过，能否证明B在新记录上一定更好？如果要检验新记录表现，应使用什么数据？"
 },
 "reference": {
  "source": "课堂模拟标签、给定预测概率，无训练",
  "previous": {
   "input": [
    6,
    4
   ],
   "score": 1,
   "p": "1/(1+exp(-1))",
   "y": 1
  },
  "labels": [
   1,
   0,
   1,
   0
  ],
  "plans": {
   "A": [
    0.6,
    0.4,
    0.8,
    0.2
   ],
   "B": [
    0.9,
    0.1,
    0.7,
    0.3
   ]
  },
  "threshold": 0.5,
  "epsilon": 1e-12
 }
}));
