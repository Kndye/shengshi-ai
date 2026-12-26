'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.MLLogisticContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 准备同一份训练、验证数据",
   "requires": [],
   "task": "直接运行，核对12条训练、10条验证。",
   "explain": "每行是[干燥程度x,真实标签y]；1需要浇水、0暂不浇水。[:,0]取第一列，[:,1]取第二列。expit是工具中Sigmoid的名字，log_loss计算平均交叉熵；两者都由本站提供。",
   "code": "import numpy as np\nfrom scipy.special import expit\nfrom sklearn.metrics import log_loss\ntrain = np.array([[0.5,0],[1.2,0],[2,0],[3,0],[3.8,1],[4.5,0],[5.2,1],[6,0],[6.8,1],[7.5,1],[8.5,1],[9.5,1]])\nvalid = np.array([[0.8,0],[2.5,0],[3.5,0],[4.2,1],[4.9,0],[5.6,1],[6.5,1],[7.8,1],[8.9,1],[9.8,1]])\nx, y = train[:, 0], train[:, 1]\nprint(\"训练 / 验证条数：\", len(train), len(valid))"
  },
  {
   "id": "probability",
   "chapter": 4,
   "title": "② 核对分数、概率和单条损失",
   "requires": [
    "data"
   ],
   "task": "运行，核对x=3、5、7的概率，以及真实标签1时的两种损失。",
   "explain": "这里的w=1、b=−5是手动示例，不是训练结果。column_stack把列并排显示；np.log是自然对数。先读懂正文，再对应这几行。",
   "code": "sample_x = np.array([3., 5., 7.])\nmanual_w, manual_b = 1., -5.\nz = manual_w * sample_x + manual_b\np = expit(z)\nprint(\"x / 分数z / 概率p：\\n\", np.column_stack([sample_x, z, p]))\nprint(\"真实标签1时，预测0.9 / 0.1的损失：\", -np.log(.9), -np.log(.1))"
  },
  {
   "id": "train",
   "chapter": 4,
   "title": "③ 用两条梯度公式学习参数",
   "requires": [
    "data"
   ],
   "task": "运行，核对第一步梯度、参数与300次更新后的训练损失。只改rate或updates，再运行③④。",
   "explain": "rate是学习率，updates是完整使用12条训练记录更新的次数；每次运行从w=b=0开始。mean求平均，i从0开始记录更新序号。先用旧参数算两个梯度，再同时更新。验证记录没有参加计算。",
   "code": "rate, updates = .1, 300\nif not np.isfinite(rate) or rate <= 0 or not isinstance(updates, int) or not 1 <= updates <= 10000:\n    raise ValueError(\"学习率需为正数，更新次数需为1～10000的整数\")\nw, b = 0., 0.\nfor i in range(updates):\n    p_train = expit(w * x + b)\n    gw, gb = np.mean((p_train - y) * x), np.mean(p_train - y)\n    w, b = w - rate * gw, b - rate * gb\n    if i == 0:\n        print(\"第一步 gw / gb / 新w / 新b：\", gw, gb, w, b)\nprint(\"实际更新次数 / w / b：\", updates, w, b)\nprint(\"训练交叉熵：\", log_loss(y, expit(w * x + b), labels=[0, 1]))"
  },
  {
   "id": "validate",
   "chapter": 4,
   "title": "④ 参数不变，核对验证和门槛",
   "requires": [
    "train"
   ],
   "task": "先运行；把threshold=.5改为.3或.7，只重跑本格。比较概率列和类别列。",
   "explain": "valid[:,0]只取验证输入，验证标签用于最后核对。>=比较门槛，astype(int)把判断转成0或1。门槛不改变w、b、概率或交叉熵；本格不训练模型。",
   "code": "threshold = .5\nif not np.isfinite(threshold) or not 0 < threshold < 1:\n    raise ValueError(\"门槛需在0与1之间\")\np_valid = expit(w * valid[:, 0] + b)\nlabels = (p_valid >= threshold).astype(int)\ncorrect = int(np.sum(labels == valid[:, 1]))\nprint(\"验证x / 真实标签 / 概率 / 预测类别：\\n\", np.column_stack([valid, p_valid, labels]))\nprint(\"门槛 / 正确条数：\", threshold, correct, \"/\", len(valid))\nprint(\"验证交叉熵：\", log_loss(valid[:, 1], p_valid, labels=[0, 1]))"
  }
 ],
 "chapters": [
  {
   "title": "先算分数，再把分数变成概率",
   "short": "分数与概率",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">逻辑回归用来分类：先估计“属于某一类”的概率，再按门槛决定类别。</p><p>沿用植物浇水例子：x是干燥程度（0～10分），y是真实标签，1表示需要浇水，0表示暂不浇水。12条训练记录用来学习，另10条验证记录用来检查。点击下方可查看两组完整数据：</p><details class=\"ml-deeper\" id=\"mll10TrainRecords\"><summary>查看完整12条训练记录</summary><p>这12条用于计算损失、梯度和更新参数。以下均为本课固定的模拟数据；标签1表示需要浇水，0表示暂不浇水。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>干燥程度x</th><th>真实标签y</th><th>标签含义</th></tr></thead><tbody><tr><td>1</td><td>0.5</td><td>0</td><td>暂不浇水</td></tr><tr><td>2</td><td>1.2</td><td>0</td><td>暂不浇水</td></tr><tr><td>3</td><td>2</td><td>0</td><td>暂不浇水</td></tr><tr><td>4</td><td>3</td><td>0</td><td>暂不浇水</td></tr><tr><td>5</td><td>3.8</td><td>1</td><td>需要浇水</td></tr><tr><td>6</td><td>4.5</td><td>0</td><td>暂不浇水</td></tr><tr><td>7</td><td>5.2</td><td>1</td><td>需要浇水</td></tr><tr><td>8</td><td>6</td><td>0</td><td>暂不浇水</td></tr><tr><td>9</td><td>6.8</td><td>1</td><td>需要浇水</td></tr><tr><td>10</td><td>7.5</td><td>1</td><td>需要浇水</td></tr><tr><td>11</td><td>8.5</td><td>1</td><td>需要浇水</td></tr><tr><td>12</td><td>9.5</td><td>1</td><td>需要浇水</td></tr></tbody></table></div></details><details class=\"ml-deeper\" id=\"mll10ValidationRecords\"><summary>查看完整10条验证记录</summary><p>这10条不参加参数更新，只用于检查学好后的模型。两张表的编号分别从1开始。以下均为本课固定的模拟数据；标签1表示需要浇水，0表示暂不浇水。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>干燥程度x</th><th>真实标签y</th><th>标签含义</th></tr></thead><tbody><tr><td>1</td><td>0.8</td><td>0</td><td>暂不浇水</td></tr><tr><td>2</td><td>2.5</td><td>0</td><td>暂不浇水</td></tr><tr><td>3</td><td>3.5</td><td>0</td><td>暂不浇水</td></tr><tr><td>4</td><td>4.2</td><td>1</td><td>需要浇水</td></tr><tr><td>5</td><td>4.9</td><td>0</td><td>暂不浇水</td></tr><tr><td>6</td><td>5.6</td><td>1</td><td>需要浇水</td></tr><tr><td>7</td><td>6.5</td><td>1</td><td>需要浇水</td></tr><tr><td>8</td><td>7.8</td><td>1</td><td>需要浇水</td></tr><tr><td>9</td><td>8.9</td><td>1</td><td>需要浇水</td></tr><tr><td>10</td><td>9.8</td><td>1</td><td>需要浇水</td></tr></tbody></table></div></details><p>干燥程度不能完全解释浇水需求，标签也没有按一个整齐门槛排列。因此模型给出概率，而不是声称每盆都能判断正确。这些是课堂模拟记录。</p><h3>1. w和b先给输入打一个分数</h3><div class=\"ml-math\" data-tex=\"z=wx+b\">z=wx+b</div><p>w是权重，b是偏置，z是分数。分数可以小于0，也可以大于1，不能直接当概率。先用手动参数w=1、b=−5：干燥程度x=7时，z=1×7−5=2。</p><h3>2. 用Sigmoid把分数映射到0～1</h3><div class=\"ml-math\" data-tex=\"p=\\sigma(z)=\\frac{1}{1+e^{-z}}\">p=\\sigma(z)=\\frac{1}{1+e^{-z}}</div><p>p表示模型估计“需要浇水”的概率；σ是这个函数的名字，e≈2.718是指数函数的常数。z=2时，e⁻²≈0.1353，因此p≈1÷1.1353≈88.1%。同理：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>输入x</th><th>分数z=x−5</th><th>概率p</th></tr></thead><tbody><tr><td>3</td><td>-2</td><td>11.9%</td></tr><tr><td>5</td><td>0</td><td>50.0%</td></tr><tr><td>7</td><td>2</td><td>88.1%</td></tr></tbody></table></div><p>z=0时p=50%；分数越大，概率越接近1，越小则越接近0。w为正时，x越大p越大；w为负则方向相反；|w|越大变化越陡。固定w，增大b会提高同一x的概率；w=0时所有x得到相同概率。</p><div id=\"mll10ParameterDemo\" data-mll10-visual-slot=\"parameters\"></div><details class=\"ml-deeper\"><summary>这个S形公式从哪里来？从“概率之比”一步步推</summary><p>Sigmoid不是从这些数据必然推出来的，而是模型的选择。逻辑回归假设：需要浇水与暂不浇水的概率之比，取自然对数后可以用直线表示。ln是以e为底的对数：</p><div class=\"ml-math\" data-tex=\"\\ln\\frac{p}{1-p}=wx+b=z\">\\ln\\frac{p}{1-p}=wx+b=z</div><p>这个比p/(1−p)叫胜算。例如p=0.8，胜算为0.8/0.2=4。对上式两边取指数，再移项、提取p：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\frac{p}{1-p}&amp;=e^z\\\\p&amp;=e^z(1-p)\\\\p(1+e^z)&amp;=e^z\\\\p&amp;=\\frac{e^z}{1+e^z}=\\frac{1}{1+e^{-z}}\\end{aligned}\">\\begin{aligned}\\frac{p}{1-p}&amp;=e^z\\\\p&amp;=e^z(1-p)\\\\p(1+e^z)&amp;=e^z\\\\p&amp;=\\frac{e^z}{1+e^z}=\\frac{1}{1+e^{-z}}\\end{aligned}</div><p>因此“对数胜算是直线”与“把直线分数送进Sigmoid”是同一种模型的两种写法。虽然名字有“回归”，本课任务是二分类。</p></details>"
  },
  {
   "title": "为什么用交叉熵衡量预测？",
   "short": "推导损失",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">真实标签是1，模型给90%比给10%合理。我们需要一个数，让更合理的预测损失更小。</p><h3>1. 先取“真实标签获得的概率”</h3><p>模型给标签1的概率是p，给标签0的是1−p。用q表示这条记录的真实标签获得的概率：</p><div class=\"ml-math\" data-tex=\"q=\\begin{cases}p,&amp;y=1\\\\1-p,&amp;y=0\\end{cases}\\quad=\\ p^y(1-p)^{1-y}\">q=\\begin{cases}p,&amp;y=1\\\\1-p,&amp;y=0\\end{cases}\\quad=\\ p^y(1-p)^{1-y}</div><p>最后的合写只是方便：y=1时剩p，y=0时剩1−p。q越大越好。</p><h3>2. 为什么取负对数？</h3><p>ln随q增大而增大；加负号后，−ln q随q增大而减小，刚好成为“越小越好”的损失。q接近1，损失接近0；q接近0，损失很大，这会重罚自信却错误的预测。</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\ell&amp;=-\\ln q\\\\&amp;=-\\ln[p^y(1-p)^{1-y}]\\\\&amp;=-[y\\ln p+(1-y)\\ln(1-p)]\\end{aligned}\">\\begin{aligned}\\ell&amp;=-\\ln q\\\\&amp;=-\\ln[p^y(1-p)^{1-y}]\\\\&amp;=-[y\\ln p+(1-y)\\ln(1-p)]\\end{aligned}</div><p>这里用了ln(ab)=ln a+ln b、ln(aᵏ)=k ln a。ℓ（小写字母ell）是一条记录的损失，叫<b>二元交叉熵</b>。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>真实标签y</th><th>模型概率p</th><th>真实标签概率q</th><th>损失−ln q</th></tr></thead><tbody><tr><td>1</td><td>0.9</td><td>0.9</td><td>≈0.105361</td></tr><tr><td>1</td><td>0.1</td><td>0.1</td><td>≈2.302585</td></tr><tr><td>0</td><td>0.9</td><td>0.1</td><td>≈2.302585</td></tr></tbody></table></div><p>p都是0.9时，标签1得到小损失，标签0得到大损失；损失必须同时看预测和真实标签。</p><h3>3. 多条记录，取平均损失</h3><p>训练有n=12条。第i条有xᵢ、yᵢ、pᵢ和ℓᵢ；Σ表示把各条相加。平均交叉熵记为J，它依赖当前w、b：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}J(w,b)&amp;=\\frac1n\\sum_{i=1}^{n}\\ell_i\\\\&amp;=-\\frac1n\\sum_{i=1}^{n}\\big[y_i\\ln p_i\\\\&amp;\\qquad\\quad +(1-y_i)\\ln(1-p_i)\\big]\\end{aligned}\">\\begin{aligned}J(w,b)&amp;=\\frac1n\\sum_{i=1}^{n}\\ell_i\\\\&amp;=-\\frac1n\\sum_{i=1}^{n}\\big[y_i\\ln p_i\\\\&amp;\\qquad\\quad +(1-y_i)\\ln(1-p_i)\\big]\\end{aligned}</div><p>初始w=b=0时，每条p=0.5。无论标签0还是1，ℓ=−ln0.5≈0.693147，所以12条的平均损失也为0.693147。</p><details class=\"ml-deeper\"><summary>为什么这等价于“让整批真实记录尽量可能”？</summary><p>在给定输入和参数后，若把各记录的标签当作独立观察，整批标签出现的概率L就是每条qᵢ相乘。L叫似然：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}L&amp;=\\prod_{i=1}^{n}q_i\\\\-\\ln L&amp;=-\\sum_{i=1}^{n}\\ln q_i\\\\&amp;=\\sum_{i=1}^{n}\\ell_i=nJ\\end{aligned}\">\\begin{aligned}L&amp;=\\prod_{i=1}^{n}q_i\\\\-\\ln L&amp;=-\\sum_{i=1}^{n}\\ln q_i\\\\&amp;=\\sum_{i=1}^{n}\\ell_i=nJ\\end{aligned}</div><p>Π表示连乘。最大化L，等价于最小化−ln L；除以固定正数n不改变最佳参数，就得到平均交叉熵。取对数还把连乘变成求和，便于计算和求导。这是选择该损失的统计依据。</p></details>"
  },
  {
   "title": "梯度为什么等于“概率减标签”？",
   "short": "推导梯度与更新",
   "duration": "15分钟",
   "html": "<p class=\"ml-lead\">要学习w、b，就要知道：它们各增加一点，损失会上升还是下降。这个变化率就是梯度。</p><p>∂表示只对其中一个变量求导，其他变量先不动。计算沿着“参数→分数z→概率p→损失ℓ”这条关系，逐段求导再相乘，叫链式法则。</p><h3>1. 先求概率p对分数z的导数</h3><p>把p=(1+e⁻ᶻ)⁻¹求导：外层幂函数带出负号，内层e⁻ᶻ又带出负号，两个负号抵消：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\frac{dp}{dz}&amp;=-(1+e^{-z})^{-2}(-e^{-z})\\\\&amp;=\\frac{e^{-z}}{(1+e^{-z})^2}\\\\&amp;=\\frac1{1+e^{-z}}\\frac{e^{-z}}{1+e^{-z}}\\\\&amp;=p(1-p)\\end{aligned}\">\\begin{aligned}\\frac{dp}{dz}&amp;=-(1+e^{-z})^{-2}(-e^{-z})\\\\&amp;=\\frac{e^{-z}}{(1+e^{-z})^2}\\\\&amp;=\\frac1{1+e^{-z}}\\frac{e^{-z}}{1+e^{-z}}\\\\&amp;=p(1-p)\\end{aligned}</div><h3>2. 再求损失ℓ对分数z的导数</h3><p>对交叉熵中的两个对数分别求导，再乘上dp/dz：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\frac{\\partial\\ell}{\\partial p}&amp;=-\\frac{y}{p}+\\frac{1-y}{1-p}\\\\\\frac{\\partial\\ell}{\\partial z}&amp;=\\frac{\\partial\\ell}{\\partial p}\\frac{dp}{dz}\\\\&amp;=\\left(-\\frac{y}{p}+\\frac{1-y}{1-p}\\right)p(1-p)\\\\&amp;=-y(1-p)+(1-y)p\\\\&amp;=-y+yp+p-yp=p-y\\end{aligned}\">\\begin{aligned}\\frac{\\partial\\ell}{\\partial p}&amp;=-\\frac{y}{p}+\\frac{1-y}{1-p}\\\\\\frac{\\partial\\ell}{\\partial z}&amp;=\\frac{\\partial\\ell}{\\partial p}\\frac{dp}{dz}\\\\&amp;=\\left(-\\frac{y}{p}+\\frac{1-y}{1-p}\\right)p(1-p)\\\\&amp;=-y(1-p)+(1-y)p\\\\&amp;=-y+yp+p-yp=p-y\\end{aligned}</div><p><b>“概率减标签”是交叉熵与Sigmoid一起求导后的结果。</b>例如真实标签1、p=0.2，p−y=−0.8，说明提高分数z可以降低这条损失；标签0、p=0.8时导数为0.8，方向相反。</p><h3>3. 把导数传到w和b，再对整批取平均</h3><p>因为z=wx+b，∂z/∂w=x、∂z/∂b=1。每条记录对w的贡献是(p−y)x，对b的贡献是p−y。把12条贡献分别求平均：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}g_w=\\frac{\\partial J}{\\partial w}&amp;=\\frac1n\\sum_{i=1}^{n}(p_i-y_i)x_i\\\\g_b=\\frac{\\partial J}{\\partial b}&amp;=\\frac1n\\sum_{i=1}^{n}(p_i-y_i)\\end{aligned}\">\\begin{aligned}g_w=\\frac{\\partial J}{\\partial w}&amp;=\\frac1n\\sum_{i=1}^{n}(p_i-y_i)x_i\\\\g_b=\\frac{\\partial J}{\\partial b}&amp;=\\frac1n\\sum_{i=1}^{n}(p_i-y_i)\\end{aligned}</div><p>初始p都为0.5。6条标签0贡献+0.5，6条标签1贡献−0.5，因此g_b=0。标签0的x之和为17.2，标签1的x之和为41.3：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}g_w&amp;=\\frac{0.5\\times17.2-0.5\\times41.3}{12}\\\\&amp;=\\frac{-12.05}{12}\\approx-1.004167\\\\g_b&amp;=\\frac{6\\times0.5+6\\times(-0.5)}{12}=0\\end{aligned}\">\\begin{aligned}g_w&amp;=\\frac{0.5\\times17.2-0.5\\times41.3}{12}\\\\&amp;=\\frac{-12.05}{12}\\approx-1.004167\\\\g_b&amp;=\\frac{6\\times0.5+6\\times(-0.5)}{12}=0\\end{aligned}</div><details class=\"ml-deeper\"><summary>展开全部12条：每个梯度贡献从哪里来？</summary><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>x</th><th>y</th><th>p−y</th><th>(p−y)x</th></tr></thead><tbody><tr><td>1</td><td>0.5</td><td>0</td><td>0.5</td><td>0.25</td></tr><tr><td>2</td><td>1.2</td><td>0</td><td>0.5</td><td>0.6</td></tr><tr><td>3</td><td>2</td><td>0</td><td>0.5</td><td>1</td></tr><tr><td>4</td><td>3</td><td>0</td><td>0.5</td><td>1.5</td></tr><tr><td>5</td><td>3.8</td><td>1</td><td>-0.5</td><td>-1.9</td></tr><tr><td>6</td><td>4.5</td><td>0</td><td>0.5</td><td>2.25</td></tr><tr><td>7</td><td>5.2</td><td>1</td><td>-0.5</td><td>-2.6</td></tr><tr><td>8</td><td>6</td><td>0</td><td>0.5</td><td>3</td></tr><tr><td>9</td><td>6.8</td><td>1</td><td>-0.5</td><td>-3.4</td></tr><tr><td>10</td><td>7.5</td><td>1</td><td>-0.5</td><td>-3.75</td></tr><tr><td>11</td><td>8.5</td><td>1</td><td>-0.5</td><td>-4.25</td></tr><tr><td>12</td><td>9.5</td><td>1</td><td>-0.5</td><td>-4.75</td></tr></tbody></table></div><p>最后两列各自加总、除以12，就是g_b和g_w；不是只用某一条记录。这里是初始参数的参考计算，后续每次都要重新计算概率和贡献。</p></details><h3>4. 沿梯度反方向，走多大一步？</h3><p>梯度指向损失上升的方向，因此做减法。α是学习率，控制改动幅度，和概率门槛不是一回事。两个梯度都先用同一组旧参数算好，再一起更新：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}w_{\\rm 新}&amp;=w-\\alpha g_w\\\\b_{\\rm 新}&amp;=b-\\alpha g_b\\end{aligned}\">\\begin{aligned}w_{\\rm 新}&amp;=w-\\alpha g_w\\\\b_{\\rm 新}&amp;=b-\\alpha g_b\\end{aligned}</div><p>取α=0.1、初始w=b=0，代入刚才的两个梯度：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}w_{\\rm 新}&amp;=0-0.1\\times(-1.004167)\\\\&amp;\\approx0.100417\\\\b_{\\rm 新}&amp;=0-0.1\\times0=0\\end{aligned}\">\\begin{aligned}w_{\\rm 新}&amp;=0-0.1\\times(-1.004167)\\\\&amp;\\approx0.100417\\\\b_{\\rm 新}&amp;=0-0.1\\times0=0\\end{aligned}</div><p>用新参数重新计算12条概率，平均损失降为约0.631050。第一步b没动，是本次正负贡献刚好抵消；下一次要重算，b一般会改变。如此重复就是训练。本例每次都用全部12条，叫批量梯度下降。</p><div class=\"ml-note\">学习率太大可能跨过低处、反而增大损失。300次只是本例的演示设置，不是固定标准；训练损失下降也不保证验证表现更好。</div><div id=\"mll10GradientDemo\" data-mll10-visual-slot=\"gradient\"></div>"
  },
  {
   "title": "概率、判断门槛与验证各管什么？",
   "short": "理解分类结果",
   "duration": "7分钟",
   "html": "<p class=\"ml-lead\">参数决定预测概率，门槛决定怎样把概率变成0或1；验证检查没有参加学习的记录。</p><h3>1. 门槛不会把概率改掉</h3><div class=\"ml-math\" data-tex=\"\\hat y=\\begin{cases}1,&amp;p\\ge t\\\\0,&amp;p&lt;t\\end{cases}\">\\hat y=\\begin{cases}1,&amp;p\\ge t\\\\0,&amp;p&lt;t\\end{cases}</div><p>t是门槛，ŷ（读“y帽”）是预测类别。假设同一条记录p=0.6，t=0.5时判1，t=0.7时判0，但p仍是0.6。改w或b会改变概率，改t只改变分类规则。</p><details class=\"ml-deeper\"><summary>50%分界在哪里？其他门槛又怎么推？</summary><p>边界处p=t，把第一节的对数胜算代入，先求z，再求x（w≠0）：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}wx+b&amp;=\\ln\\frac{t}{1-t}\\\\x&amp;=\\frac{\\ln[t/(1-t)]-b}{w}\\end{aligned}\">\\begin{aligned}wx+b&amp;=\\ln\\frac{t}{1-t}\\\\x&amp;=\\frac{\\ln[t/(1-t)]-b}{w}\\end{aligned}</div><p>t=0.5时，ln(0.5/0.5)=0，得到x=−b/w。w&gt;0时右侧是类别1，w&lt;0时方向反转；w=0则不存在唯一的位置分界。</p></details><h3>2. 固定模型，用同一份验证检查</h3><p>默认从w=b=0出发，以学习率0.1更新300次，得到w≈0.546486、b≈−2.406457，训练交叉熵约0.397741。下表是同一模型在10条固定验证上的<b>参考结果</b>，供阅读；实际代码输出在下一节：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>门槛t</th><th>验证正确</th><th>验证平均交叉熵</th></tr></thead><tbody><tr><td>0.3</td><td>8/10</td><td>0.347127</td></tr><tr><td>0.5</td><td>8/10</td><td>0.347127</td></tr><tr><td>0.7</td><td>8/10</td><td>0.347127</td></tr></tbody></table></div><p>三个门槛都正确8条，但并非错的是同样两条：例如验证x=4.2、真实标签1，概率约0.472，门槛0.3时判对、0.5时判错。交叉熵相同，是因为参数和概率没变。</p><div class=\"ml-math\" data-tex=\"\\text{准确率}=\\frac{\\text{判断正确条数}}{\\text{验证总条数}}=\\frac8{10}=80\\%\">\\text{准确率}=\\frac{\\text{判断正确条数}}{\\text{验证总条数}}=\\frac8{10}=80\\%</div><p>交叉熵衡量给真实标签的概率好不好；准确率只看分出的类别对不对。单条概率80%，不表示模型准确率80%。</p><p>验证记录不参加梯度更新，可以帮助比较学习率、更新次数或门槛。选定方案后的正式验收还应另留独立测试；本课没有独立测试。</p>"
  },
  {
   "title": "四格短Python，核对讲义中的计算",
   "short": "用代码核对",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">准备数据 → 核对概率和损失 → 用梯度学习 → 检查验证。代码已写好，按顺序运行即可。</p><p>只保留与原理对应的计算，不需要手写长函数或绘图。正文参考表固定；下面显示当前代码的真实输出。修改参数后，重跑本格及依赖格。</p><div id=\"mll10PythonControls\"></div><div data-mll10-code-slot=\"data\"></div><div data-mll10-code-slot=\"probability\"></div><div data-mll10-code-slot=\"train\"></div><div data-mll10-code-slot=\"validate\"></div><div id=\"mll10Reflection\"></div><section class=\"ml-finish\"><h3>学完带走讲义与记录</h3><p>填写并点击“保存这份说明”后，再下载学习记录TXT交给老师。TXT包含题目、学生信息和已保存回答；Notebook保留完整讲义、代码与实际输出。</p><p>客户端无需安装Python，运行资源随本站和便携版提供。Notebook包含完整讲义、公式推导、参考表、当前代码与实际输出。菜单往返留草稿，刷新重来；需要留存请在这里下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-mll10-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-mll10-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reference": {
  "manual": [
   {
    "x": 3,
    "z": -2,
    "p": 0.11920292202211755
   },
   {
    "x": 5,
    "z": 0,
    "p": 0.5
   },
   {
    "x": 7,
    "z": 2,
    "p": 0.8807970779778823
   }
  ],
  "initial": {
   "loss": 0.6931471805599453,
   "gw": -1.0041666666666667,
   "gb": 0,
   "rows": [
    {
     "id": 1,
     "x": 0.5,
     "y": 0,
     "z": 0,
     "p": 0.5,
     "error": 0.5,
     "loss": 0.6931471805599453,
     "gw": 0.25,
     "gb": 0.5
    },
    {
     "id": 2,
     "x": 1.2,
     "y": 0,
     "z": 0,
     "p": 0.5,
     "error": 0.5,
     "loss": 0.6931471805599453,
     "gw": 0.6,
     "gb": 0.5
    },
    {
     "id": 3,
     "x": 2,
     "y": 0,
     "z": 0,
     "p": 0.5,
     "error": 0.5,
     "loss": 0.6931471805599453,
     "gw": 1,
     "gb": 0.5
    },
    {
     "id": 4,
     "x": 3,
     "y": 0,
     "z": 0,
     "p": 0.5,
     "error": 0.5,
     "loss": 0.6931471805599453,
     "gw": 1.5,
     "gb": 0.5
    },
    {
     "id": 5,
     "x": 3.8,
     "y": 1,
     "z": 0,
     "p": 0.5,
     "error": -0.5,
     "loss": 0.6931471805599453,
     "gw": -1.9,
     "gb": -0.5
    },
    {
     "id": 6,
     "x": 4.5,
     "y": 0,
     "z": 0,
     "p": 0.5,
     "error": 0.5,
     "loss": 0.6931471805599453,
     "gw": 2.25,
     "gb": 0.5
    },
    {
     "id": 7,
     "x": 5.2,
     "y": 1,
     "z": 0,
     "p": 0.5,
     "error": -0.5,
     "loss": 0.6931471805599453,
     "gw": -2.6,
     "gb": -0.5
    },
    {
     "id": 8,
     "x": 6,
     "y": 0,
     "z": 0,
     "p": 0.5,
     "error": 0.5,
     "loss": 0.6931471805599453,
     "gw": 3,
     "gb": 0.5
    },
    {
     "id": 9,
     "x": 6.8,
     "y": 1,
     "z": 0,
     "p": 0.5,
     "error": -0.5,
     "loss": 0.6931471805599453,
     "gw": -3.4,
     "gb": -0.5
    },
    {
     "id": 10,
     "x": 7.5,
     "y": 1,
     "z": 0,
     "p": 0.5,
     "error": -0.5,
     "loss": 0.6931471805599453,
     "gw": -3.75,
     "gb": -0.5
    },
    {
     "id": 11,
     "x": 8.5,
     "y": 1,
     "z": 0,
     "p": 0.5,
     "error": -0.5,
     "loss": 0.6931471805599453,
     "gw": -4.25,
     "gb": -0.5
    },
    {
     "id": 12,
     "x": 9.5,
     "y": 1,
     "z": 0,
     "p": 0.5,
     "error": -0.5,
     "loss": 0.6931471805599453,
     "gw": -4.75,
     "gb": -0.5
    }
   ]
  },
  "first": {
   "w": 0.10041666666666667,
   "b": 0,
   "before": {
    "w": 0,
    "b": 0,
    "loss": 0.6931471805599453,
    "gw": -1.0041666666666667,
    "gb": 0
   },
   "deltaW": 0.10041666666666667,
   "deltaB": 0,
   "loss": 0.631050193492171
  },
  "trained": {
   "w": 0.5464856886942723,
   "b": -2.4064574502627956,
   "loss": 0.3977412993541454,
   "rate": 0.1,
   "updates": 300
  },
  "validation": [
   {
    "threshold": 0.3,
    "correct": 8,
    "total": 10,
    "accuracy": 0.8,
    "loss": 0.3471270301826008,
    "rows": [
     {
      "id": 1,
      "x": 0.8,
      "y": 0,
      "z": -1.9692688993073777,
      "p": 0.12246743591842228,
      "error": 0.12246743591842228,
      "loss": 0.13064121426620154,
      "gw": 0.09797394873473783,
      "gb": 0.12246743591842228,
      "prediction": 0
     },
     {
      "id": 2,
      "x": 2.5,
      "y": 0,
      "z": -1.0402432285271148,
      "p": 0.2611030655339059,
      "error": 0.2611030655339059,
      "loss": 0.3025968339766338,
      "gw": 0.6527576638347647,
      "gb": 0.2611030655339059,
      "prediction": 0
     },
     {
      "id": 3,
      "x": 3.5,
      "y": 0,
      "z": -0.49375753983284265,
      "p": 0.3790087876429684,
      "error": 0.3790087876429684,
      "loss": 0.47643834794261175,
      "gw": 1.3265307567503895,
      "gb": 0.3790087876429684,
      "prediction": 1
     },
     {
      "id": 4,
      "x": 4.2,
      "y": 1,
      "z": -0.11121755774685171,
      "p": 0.47222423533098357,
      "error": -0.5277757646690164,
      "loss": 0.7503013313551331,
      "gw": -2.216658211609869,
      "gb": -0.5277757646690164,
      "prediction": 1
     },
     {
      "id": 5,
      "x": 4.9,
      "y": 0,
      "z": 0.271322424339139,
      "p": 0.5674175293630521,
      "error": 0.5674175293630521,
      "loss": 0.8379822872343644,
      "gw": 2.780345893878956,
      "gb": 0.5674175293630521,
      "prediction": 1
     },
     {
      "id": 6,
      "x": 5.6,
      "y": 1,
      "z": 0.6538624064251288,
      "p": 0.6578803185390691,
      "error": -0.34211968146093086,
      "loss": 0.41873225091895505,
      "gw": -1.9158702161812127,
      "gb": -0.34211968146093086,
      "prediction": 1
     },
     {
      "id": 7,
      "x": 6.5,
      "y": 1,
      "z": 1.1456995262499743,
      "p": 0.7587245414568548,
      "error": -0.24127545854314525,
      "loss": 0.2761164904407368,
      "gw": -1.568290480530444,
      "gb": -0.24127545854314525,
      "prediction": 1
     },
     {
      "id": 8,
      "x": 7.8,
      "y": 1,
      "z": 1.856130921552528,
      "p": 0.8648453377358734,
      "error": -0.13515466226412665,
      "loss": 0.14520458834228678,
      "gw": -1.0542063656601879,
      "gb": -0.13515466226412665,
      "prediction": 1
     },
     {
      "id": 9,
      "x": 8.9,
      "y": 1,
      "z": 2.457265179116228,
      "p": 0.9210911186090729,
      "error": -0.07890888139092711,
      "loss": 0.0821963131915573,
      "gw": -0.7022890443792513,
      "gb": -0.07890888139092711,
      "prediction": 1
     },
     {
      "id": 10,
      "x": 9.8,
      "y": 1,
      "z": 2.9491022989410736,
      "p": 0.9502210434304275,
      "error": -0.04977895656957254,
      "loss": 0.051060644157527375,
      "gw": -0.4878337743818109,
      "gb": -0.04977895656957254,
      "prediction": 1
     }
    ]
   },
   {
    "threshold": 0.5,
    "correct": 8,
    "total": 10,
    "accuracy": 0.8,
    "loss": 0.3471270301826008,
    "rows": [
     {
      "id": 1,
      "x": 0.8,
      "y": 0,
      "z": -1.9692688993073777,
      "p": 0.12246743591842228,
      "error": 0.12246743591842228,
      "loss": 0.13064121426620154,
      "gw": 0.09797394873473783,
      "gb": 0.12246743591842228,
      "prediction": 0
     },
     {
      "id": 2,
      "x": 2.5,
      "y": 0,
      "z": -1.0402432285271148,
      "p": 0.2611030655339059,
      "error": 0.2611030655339059,
      "loss": 0.3025968339766338,
      "gw": 0.6527576638347647,
      "gb": 0.2611030655339059,
      "prediction": 0
     },
     {
      "id": 3,
      "x": 3.5,
      "y": 0,
      "z": -0.49375753983284265,
      "p": 0.3790087876429684,
      "error": 0.3790087876429684,
      "loss": 0.47643834794261175,
      "gw": 1.3265307567503895,
      "gb": 0.3790087876429684,
      "prediction": 0
     },
     {
      "id": 4,
      "x": 4.2,
      "y": 1,
      "z": -0.11121755774685171,
      "p": 0.47222423533098357,
      "error": -0.5277757646690164,
      "loss": 0.7503013313551331,
      "gw": -2.216658211609869,
      "gb": -0.5277757646690164,
      "prediction": 0
     },
     {
      "id": 5,
      "x": 4.9,
      "y": 0,
      "z": 0.271322424339139,
      "p": 0.5674175293630521,
      "error": 0.5674175293630521,
      "loss": 0.8379822872343644,
      "gw": 2.780345893878956,
      "gb": 0.5674175293630521,
      "prediction": 1
     },
     {
      "id": 6,
      "x": 5.6,
      "y": 1,
      "z": 0.6538624064251288,
      "p": 0.6578803185390691,
      "error": -0.34211968146093086,
      "loss": 0.41873225091895505,
      "gw": -1.9158702161812127,
      "gb": -0.34211968146093086,
      "prediction": 1
     },
     {
      "id": 7,
      "x": 6.5,
      "y": 1,
      "z": 1.1456995262499743,
      "p": 0.7587245414568548,
      "error": -0.24127545854314525,
      "loss": 0.2761164904407368,
      "gw": -1.568290480530444,
      "gb": -0.24127545854314525,
      "prediction": 1
     },
     {
      "id": 8,
      "x": 7.8,
      "y": 1,
      "z": 1.856130921552528,
      "p": 0.8648453377358734,
      "error": -0.13515466226412665,
      "loss": 0.14520458834228678,
      "gw": -1.0542063656601879,
      "gb": -0.13515466226412665,
      "prediction": 1
     },
     {
      "id": 9,
      "x": 8.9,
      "y": 1,
      "z": 2.457265179116228,
      "p": 0.9210911186090729,
      "error": -0.07890888139092711,
      "loss": 0.0821963131915573,
      "gw": -0.7022890443792513,
      "gb": -0.07890888139092711,
      "prediction": 1
     },
     {
      "id": 10,
      "x": 9.8,
      "y": 1,
      "z": 2.9491022989410736,
      "p": 0.9502210434304275,
      "error": -0.04977895656957254,
      "loss": 0.051060644157527375,
      "gw": -0.4878337743818109,
      "gb": -0.04977895656957254,
      "prediction": 1
     }
    ]
   },
   {
    "threshold": 0.7,
    "correct": 8,
    "total": 10,
    "accuracy": 0.8,
    "loss": 0.3471270301826008,
    "rows": [
     {
      "id": 1,
      "x": 0.8,
      "y": 0,
      "z": -1.9692688993073777,
      "p": 0.12246743591842228,
      "error": 0.12246743591842228,
      "loss": 0.13064121426620154,
      "gw": 0.09797394873473783,
      "gb": 0.12246743591842228,
      "prediction": 0
     },
     {
      "id": 2,
      "x": 2.5,
      "y": 0,
      "z": -1.0402432285271148,
      "p": 0.2611030655339059,
      "error": 0.2611030655339059,
      "loss": 0.3025968339766338,
      "gw": 0.6527576638347647,
      "gb": 0.2611030655339059,
      "prediction": 0
     },
     {
      "id": 3,
      "x": 3.5,
      "y": 0,
      "z": -0.49375753983284265,
      "p": 0.3790087876429684,
      "error": 0.3790087876429684,
      "loss": 0.47643834794261175,
      "gw": 1.3265307567503895,
      "gb": 0.3790087876429684,
      "prediction": 0
     },
     {
      "id": 4,
      "x": 4.2,
      "y": 1,
      "z": -0.11121755774685171,
      "p": 0.47222423533098357,
      "error": -0.5277757646690164,
      "loss": 0.7503013313551331,
      "gw": -2.216658211609869,
      "gb": -0.5277757646690164,
      "prediction": 0
     },
     {
      "id": 5,
      "x": 4.9,
      "y": 0,
      "z": 0.271322424339139,
      "p": 0.5674175293630521,
      "error": 0.5674175293630521,
      "loss": 0.8379822872343644,
      "gw": 2.780345893878956,
      "gb": 0.5674175293630521,
      "prediction": 0
     },
     {
      "id": 6,
      "x": 5.6,
      "y": 1,
      "z": 0.6538624064251288,
      "p": 0.6578803185390691,
      "error": -0.34211968146093086,
      "loss": 0.41873225091895505,
      "gw": -1.9158702161812127,
      "gb": -0.34211968146093086,
      "prediction": 0
     },
     {
      "id": 7,
      "x": 6.5,
      "y": 1,
      "z": 1.1456995262499743,
      "p": 0.7587245414568548,
      "error": -0.24127545854314525,
      "loss": 0.2761164904407368,
      "gw": -1.568290480530444,
      "gb": -0.24127545854314525,
      "prediction": 1
     },
     {
      "id": 8,
      "x": 7.8,
      "y": 1,
      "z": 1.856130921552528,
      "p": 0.8648453377358734,
      "error": -0.13515466226412665,
      "loss": 0.14520458834228678,
      "gw": -1.0542063656601879,
      "gb": -0.13515466226412665,
      "prediction": 1
     },
     {
      "id": 9,
      "x": 8.9,
      "y": 1,
      "z": 2.457265179116228,
      "p": 0.9210911186090729,
      "error": -0.07890888139092711,
      "loss": 0.0821963131915573,
      "gw": -0.7022890443792513,
      "gb": -0.07890888139092711,
      "prediction": 1
     },
     {
      "id": 10,
      "x": 9.8,
      "y": 1,
      "z": 2.9491022989410736,
      "p": 0.9502210434304275,
      "error": -0.04977895656957254,
      "loss": 0.051060644157527375,
      "gw": -0.4878337743818109,
      "gb": -0.04977895656957254,
      "prediction": 1
     }
    ]
   }
  ]
 },
 "reflection": {
  "question": "第1题 · 分数、概率和类别：模型w=1、b=−5，新植物干燥程度x=6。请算分数z和概率p=1/(1+e⁻ᶻ)（可用e⁻¹≈0.3679）；分别用门槛0.5和0.8判断类别，并解释改门槛是否改变p。单条p约73%是否表示模型准确率约73%？",
  "application": "第2题 · 损失为什么要看标签：同一真实标签y=1，两次预测p=0.2和p=0.8。用ℓ=−ln p计算单条损失（可用ln0.2≈−1.6094、ln0.8≈−0.2231），说明哪次更合理；再用∂ℓ/∂z=p−y判断p=0.2时应让分数z增大还是减小，并解释原因。",
  "reason": "第3题 · 第一轮b不动，是否没学到：12条训练中，标签0与1各6条，干燥程度x之和分别为17.2与41.3。初始w=b=0，每条p=0.5。请算整批梯度gw=平均[(p−y)x]、gb=平均(p−y)，再用α=0.1算新w、新b。为什么gb=0不代表训练无效，也不代表以后b一直不变？"
 },
 "number": 10,
 "title": "逻辑回归：从分数到概率"
}));
