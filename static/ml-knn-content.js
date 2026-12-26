'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.MLKnnContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "cells": [
  {
   "id": "data",
   "chapter": 3,
   "title": "① 准备已知记录和验证记录",
   "requires": [],
   "task": "直接运行，核对16条训练、12条验证。",
   "explain": "X每行依次是干燥程度、卷曲程度，y是对应类别：0暂不浇水，1需要浇水。X_valid、y_valid是另留的12条记录，不参加fit；所有数据均为课堂模拟。",
   "code": "import numpy as np\nfrom sklearn.neighbors import KNeighborsClassifier\nfrom sklearn.preprocessing import MinMaxScaler\nfrom sklearn.pipeline import make_pipeline\nX = np.array([[1,1],[1.4,3.2],[2.6,1.8],[2.3,4.4],[4.2,2.4],[5.8,1.6],[1.7,6.5],[3.1,5.1],[4.8,5.6],[4.4,6.4],[5.5,4.7],[7,6.2],[6.8,8.4],[8.3,5.6],[8.5,8.2],[5.2,8.8]], dtype=float)\ny = np.array([0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1])\nX_valid = np.array([[1.2,2.2],[2.1,3.4],[3.3,2.8],[5.3,2.1],[2,6.3],[3.7,4.6],[4.1,5.5],[4.9,6.1],[6.4,5.1],[7.2,7.1],[8.4,6.3],[5.9,8.1]], dtype=float)\ny_valid = np.array([0,0,0,0,0,1,1,1,1,1,1,1])\nnames = [\"暂不浇水\", \"需要浇水\"]\nprint(\"训练 / 验证条数：\", len(X), len(X_valid))"
  },
  {
   "id": "distance",
   "chapter": 3,
   "title": "② 用原刻度核对最近3个邻居",
   "requires": [
    "data"
   ],
   "task": "直接运行，与02的邻居表核对。将query改成[[6.,6.]]后，只重跑②，观察邻居变化。",
   "explain": "axis=1表示每行两个平方相加；argsort从小到大排序，[:3]取前三条，显示编号时加1。bincount统计两类票数。这里用原刻度复现手算；X−Q与手算Q−X符号相反，平方结果相同。",
   "code": "query = np.array([[4., 5.]])\nd2 = np.sum((X - query) ** 2, axis=1)\nnearest = np.argsort(d2, kind=\"stable\")[:3]\nprint(\"邻居编号：\", nearest + 1)\nprint(\"距离平方：\", d2[nearest].round(3))\nprint(\"0类 / 1类票数：\", np.bincount(y[nearest], minlength=2))"
  },
  {
   "id": "compare",
   "chapter": 3,
   "title": "③ 按相同规则验证不同K",
   "requires": [
    "data"
   ],
   "task": "直接运行，核对K=1、3、5、7的验证成绩。这里使用按训练范围缩放后的距离。",
   "explain": "make_pipeline先缩放，再做KNN；fit只接收训练数据。predict判断验证记录，再与真实标签比较。models保存各个K的模型，scores保存验证正确条数。它们只在Python环境中保留。",
   "code": "models, scores = {}, {}\nfor k in [1, 3, 5, 7]:\n    m = make_pipeline(MinMaxScaler(), KNeighborsClassifier(n_neighbors=k))\n    m.fit(X, y)\n    models[k] = m\n    scores[k] = int((m.predict(X_valid) == y_valid).sum())\n    print(\"K =\", k, \"；验证正确：\", scores[k], \"/\", len(y_valid))"
  },
  {
   "id": "new",
   "chapter": 3,
   "title": "④ 用验证选出的K判断新记录",
   "requires": [
    "compare"
   ],
   "task": "运行，再把new_plant改成[[6.,6.]]，只重跑本格；没有真实标签，不判预测对错。",
   "explain": "max选验证正确条数最多的K；本例是5。predict_proba在默认等权KNN中给出邻居投票比例，按0/1类别排列，不是现实中需要浇水的真实概率。本格使用③已拟合的缩放流程，不会重新训练。",
   "code": "chosen_k = max(scores, key=scores.get)\nnew_plant = np.array([[4., 5.]])\nmodel = models[chosen_k]\nprint(\"选中K：\", chosen_k, \"；判断：\", names[int(model.predict(new_plant)[0])])\nprint(\"0类 / 1类投票比例：\", model.predict_proba(new_plant)[0])"
  }
 ],
 "chapters": [
  {
   "title": "KNN：先找相似记录，再判断类别",
   "short": "它怎样判断",
   "duration": "5分钟",
   "html": "<p class=\"ml-lead\">一盆新植物该分到哪类？KNN的办法很直接：找出最相似的K条已知记录，让它们投票。</p><p>本课用两个特征描述植物：土壤干燥程度x₁、叶片卷曲程度x₂，都是0～10分。类别记作0“暂不浇水”、1“需要浇水”。下面是16条模拟训练记录中的几条：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>干燥x₁</th><th>卷曲x₂</th><th>已知类别</th></tr></thead><tbody><tr><td>1</td><td>1</td><td>1</td><td>0 · 暂不浇水</td></tr><tr><td>8</td><td>3.1</td><td>5.1</td><td>0 · 暂不浇水</td></tr><tr><td>9</td><td>4.8</td><td>5.6</td><td>1 · 需要浇水</td></tr><tr><td>10</td><td>4.4</td><td>6.4</td><td>1 · 需要浇水</td></tr></tbody></table></div><p>现在有一盆Q=(4,5)，类别未知。“近”表示两个特征的数值相似，不是两盆植物在校园里摆得近。K=3表示找最近3条记录，每条一票，多的一类就是预测。</p><h3>它的“学习”在哪里？</h3><p>本课的基础KNN主要保留训练样本及标签，预测时才查距离和邻居；不需要像线性回归那样反复更新一条直线的权重。K由我们通过验证选择，不是从某个新点的正确答案倒推。</p><div class=\"ml-note\">KNN是分类方法：输入两个特征，输出一个类别。本课全为模拟数据，用于理解原理，不是实际植物养护建议。</div><details class=\"ml-deeper\"><summary>查看完整16条训练记录</summary><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>干燥x₁</th><th>卷曲x₂</th><th>类别</th></tr></thead><tbody><tr><td>1</td><td>1</td><td>1</td><td>0</td></tr><tr><td>2</td><td>1.4</td><td>3.2</td><td>0</td></tr><tr><td>3</td><td>2.6</td><td>1.8</td><td>0</td></tr><tr><td>4</td><td>2.3</td><td>4.4</td><td>0</td></tr><tr><td>5</td><td>4.2</td><td>2.4</td><td>0</td></tr><tr><td>6</td><td>5.8</td><td>1.6</td><td>0</td></tr><tr><td>7</td><td>1.7</td><td>6.5</td><td>0</td></tr><tr><td>8</td><td>3.1</td><td>5.1</td><td>0</td></tr><tr><td>9</td><td>4.8</td><td>5.6</td><td>1</td></tr><tr><td>10</td><td>4.4</td><td>6.4</td><td>1</td></tr><tr><td>11</td><td>5.5</td><td>4.7</td><td>1</td></tr><tr><td>12</td><td>7</td><td>6.2</td><td>1</td></tr><tr><td>13</td><td>6.8</td><td>8.4</td><td>1</td></tr><tr><td>14</td><td>8.3</td><td>5.6</td><td>1</td></tr><tr><td>15</td><td>8.5</td><td>8.2</td><td>1</td></tr><tr><td>16</td><td>5.2</td><td>8.8</td><td>1</td></tr></tbody></table></div></details>"
  },
  {
   "title": "从两点距离，推到邻居投票",
   "short": "距离与投票推导",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">KNN的计算只有三步：算距离 → 从近到远排序 → 取前K个投票。先用原始0～10刻度手算。</p><h3>1. 两个差值，为什么要平方相加？</h3><p>新点Q=(4,5)，1号记录P=(1,1)。横向差4−1=3，纵向差5−1=4，两方向垂直，形成直角三角形。</p><div class=\"ml-math\" data-tex=\"d^2=3^2+4^2=9+16=25\">d^2=3^2+4^2=9+16=25</div><p>勾股定理给的是斜边的平方。距离不能为负，取非负平方根：</p><div class=\"ml-math\" data-tex=\"d=\\sqrt{25}=5\">d=\\sqrt{25}=5</div><p>对任意Q=(q₁,q₂)和P=(x₁,x₂)，把3、4换成两个特征的差，就得到：</p><div class=\"ml-math\" data-tex=\"\\boxed{d(Q,P)=\\sqrt{(q_1-x_1)^2+(q_2-x_2)^2}}\">\\boxed{d(Q,P)=\\sqrt{(q_1-x_1)^2+(q_2-x_2)^2}}</div><p>下标1、2表示两个特征。差值即使为负，平方也非负；Q−P或P−Q算出的距离相同。只比较远近时，可直接比较d²，省去开平方，顺序不变。</p><h3>2. 同样计算全部记录，再按距离排序</h3><p>例如8号P=(3.1,5.1)：</p><div class=\"ml-math\" data-tex=\"d_8^2=(4-3.1)^2+(5-5.1)^2=0.9^2+(-0.1)^2=0.82\">d_8^2=(4-3.1)^2+(5-5.1)^2=0.9^2+(-0.1)^2=0.82</div><div class=\"ml-math\" data-tex=\"d_8=\\sqrt{0.82}\\approx0.906\">d_8=\\sqrt{0.82}\\approx0.906</div><p>对16条全部计算后，最近7条如下。表中距离显示到小数3位，排序使用完整数值：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>远近顺序</th><th>编号</th><th>距离平方d²</th><th>距离d</th><th>类别</th></tr></thead><tbody><tr><td>1</td><td>8</td><td>0.82</td><td>0.906</td><td>0</td></tr><tr><td>2</td><td>9</td><td>1</td><td>1</td><td>1</td></tr><tr><td>3</td><td>10</td><td>2.12</td><td>1.456</td><td>1</td></tr><tr><td>4</td><td>11</td><td>2.34</td><td>1.53</td><td>1</td></tr><tr><td>5</td><td>4</td><td>3.25</td><td>1.803</td><td>0</td></tr><tr><td>6</td><td>5</td><td>6.8</td><td>2.608</td><td>0</td></tr><tr><td>7</td><td>7</td><td>7.54</td><td>2.746</td><td>0</td></tr></tbody></table></div><p>因此K=3取8、9、10号，不能任意挑三条，也不需要把距离当作权重。本课每位邻居都是一票。</p><h3>3. 数票数，得到预测类别</h3><p>这三条的标签是0、1、1。0类一票、1类两票，所以预测“需要浇水”。</p><div class=\"ml-math\" data-tex=\"v_0=1,\\quad v_1=2,\\quad \\hat y=1\">v_0=1,\\quad v_1=2,\\quad \\hat y=1</div><p>v₀、v₁分别是两类票数，ŷ表示预测类别。1类的投票比例是2÷3≈66.7%；这描述三个邻居，不是现实中需要浇水的真实概率。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>K</th><th>0类票数</th><th>1类票数</th><th>对同一个Q的预测</th></tr></thead><tbody><tr><td>1</td><td>1</td><td>0</td><td>暂不浇水</td></tr><tr><td>3</td><td>1</td><td>2</td><td>需要浇水</td></tr><tr><td>5</td><td>2</td><td>3</td><td>需要浇水</td></tr><tr><td>7</td><td>4</td><td>3</td><td>暂不浇水</td></tr></tbody></table></div><p>K=1只听最近一条，易受个别记录影响；K太大又可能纳入较远的其他类别。K=3和K=5在这个点上判断相同，也不代表它们对所有新点都一样。</p><div id=\"mlkNeighborVisual\" data-mlk-visual-slot=\"neighbors\"></div><details class=\"ml-deeper\"><summary>把“数票、选最多”写成一般公式</summary><p>令Nₖ(Q)表示Q最近的K条训练记录编号，yᵢ是第i条的已知标签。指示函数I(条件)在条件成立时为1，否则为0。数类别c的票，就是把所有“属于c”的1加起来：</p><div class=\"ml-math\" data-tex=\"v_c=\\sum_{i\\in N_k(Q)}I(y_i=c),\\qquad \\hat y=\\arg\\max_{c\\in\\{0,1\\}}v_c\">v_c=\\sum_{i\\in N_k(Q)}I(y_i=c),\\qquad \\hat y=\\arg\\max_{c\\in\\{0,1\\}}v_c</div><p>arg max的意思是“选票数最大的那个类别”，不是返回票数本身。投票比例为v꜀/K，两类加起来为1。以上三邻居：v₁=I(0=1)+I(1=1)+I(1=1)=0+1+1=2。</p><p>二分类选奇数K可避免票数相同；距离相同仍可能影响邻居选择。本页参考排序在同距离时按编号，工具对并列的约定可能不同；默认例子的K边界没有距离并列。多分类即使用奇数K，也可能同票。</p></details><details class=\"ml-deeper\"><summary>三个以上特征，距离怎么写？</summary><p>先合成前两个垂直分量，再和第三个垂直分量用勾股定理，所以三维距离平方为三个差值平方之和。推广到m个特征：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}d^2&amp;=\\sum_{j=1}^{m}(q_j-x_j)^2\\\\d&amp;=\\sqrt{\\sum_{j=1}^{m}(q_j-x_j)^2}\\end{aligned}\">\\begin{aligned}d^2&amp;=\\sum_{j=1}^{m}(q_j-x_j)^2\\\\d&amp;=\\sqrt{\\sum_{j=1}^{m}(q_j-x_j)^2}\\end{aligned}</div><p>j表示第几个特征，Σ表示把各项相加。是否应该等权相加，还要考虑特征的尺度及实际含义。</p></details>"
  },
  {
   "title": "距离受什么影响，K又怎样选择？",
   "short": "尺度与验证",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">算距离前先确定衡量规则；选K时比较同一份验证记录。只看一个新点，判断不出哪个K更好。</p><h3>1. 刻度变大，会放大该特征的影响</h3><p>另取Q=(4.5,3.5)，比较5号P=(4.2,2.4)与10号P=(4.4,6.4)。原刻度下：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}d_5^2&amp;=0.3^2+1.1^2=1.30\\\\d_{10}^2&amp;=0.1^2+(-2.9)^2=8.42\\end{aligned}\">\\begin{aligned}d_5^2&amp;=0.3^2+1.1^2=1.30\\\\d_{10}^2&amp;=0.1^2+(-2.9)^2=8.42\\end{aligned}</div><p>若只把干燥刻度乘10，植物本身没变，横向差却分别变成3、1：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\widetilde d_5^2&amp;=3^2+1.1^2=10.21\\\\\\widetilde d_{10}^2&amp;=1^2+(-2.9)^2=9.41\\end{aligned}\">\\begin{aligned}\\widetilde d_5^2&amp;=3^2+1.1^2=10.21\\\\\\widetilde d_{10}^2&amp;=1^2+(-2.9)^2=9.41\\end{aligned}</div><p>对全部16条核对，最近邻从5号变成10号。刻度放大10倍，平方项就放大100倍，干燥程度在距离里“声音更大”了。</p><h3>2. 用训练范围，把两列换到可比刻度</h3><p>干燥程度的训练最小值为1、最大值8.5，范围7.5。先减最小值，把起点移到0；再除以范围，让训练最大值变成1：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}x&#39;&amp;=\\frac{x-1}{8.5-1}\\\\x=4.5&amp;\\Rightarrow x&#39;=\\frac{4.5-1}{7.5}\\approx0.467\\end{aligned}\">\\begin{aligned}x&#39;&amp;=\\frac{x-1}{8.5-1}\\\\x=4.5&amp;\\Rightarrow x&#39;=\\frac{4.5-1}{7.5}\\approx0.467\\end{aligned}</div><p>x′表示原值x缩放后的结果。一般写为：</p><div class=\"ml-math\" data-tex=\"\\boxed{x&#39;=\\frac{x-x_{\\min}}{x_{\\max}-x_{\\min}}}\">\\boxed{x&#39;=\\frac{x-x_{\\min}}{x_{\\max}-x_{\\min}}}</div><p>每列分别处理。卷曲程度的训练范围是1～8.8；缩放后的新点Q约为(0.467,0.321)，再用前面的距离公式找邻居。</p><details class=\"ml-deeper\"><summary>为什么换单位后，缩放结果相同？</summary><p>横轴乘10后，原值4.5变45，训练最小/最大值1和8.5变10和85。分子分母同时乘10，约掉：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\frac{45-10}{85-10}&amp;=\\frac{10(4.5-1)}{10(8.5-1)}\\\\&amp;=\\frac{4.5-1}{8.5-1}\\end{aligned}\">\\begin{aligned}\\frac{45-10}{85-10}&amp;=\\frac{10(4.5-1)}{10(8.5-1)}\\\\&amp;=\\frac{4.5-1}{8.5-1}\\end{aligned}</div><p>训练最小/最大值只由16条训练记录确定，新点和验证沿用。超范围输入允许小于0或大于1，不裁剪；本课各列范围均非0。缩放让刻度可比，不保证一定更准，也不代表所有特征都同样重要。</p></details><h3>3. 用相同验证数据选择K</h3><p>固定上述缩放规则，对另留的12条验证记录逐条预测，与真实标签比较。默认代码的参考结果如下；它不随你编辑代码改变，实际输出在下一节。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>K</th><th>验证正确条数</th><th>验证准确率</th></tr></thead><tbody><tr><td>1</td><td>11/12</td><td>91.7%</td></tr><tr><td>3</td><td>11/12</td><td>91.7%</td></tr><tr><td>5</td><td>12/12</td><td>100.0%</td></tr><tr><td>7</td><td>11/12</td><td>91.7%</td></tr></tbody></table></div><p>例如K=3判对11条，准确率=11÷12≈91.7%；K=5判对12条，因此在这四个候选中选5。</p><div class=\"ml-math\" data-tex=\"\\text{准确率}=\\frac{\\text{判断正确条数}}{\\text{验证总条数}}\">\\text{准确率}=\\frac{\\text{判断正确条数}}{\\text{验证总条数}}</div><p>12/12只代表本次小验证集，不是“永远100%”。验证用来选K，选定后还应另留独立测试验收；本课没有独立测试。</p><div class=\"ml-note\">02手算使用原刻度；本节验证与最后代码③④统一按训练范围缩放。距离规则变了，不能把两种距离数值直接混在同一张排名表里比较。</div>"
  },
  {
   "title": "四格短Python，核对讲义",
   "short": "用代码核对",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">准备数据 → 核对距离与票数 → 验证不同K → 预测新记录。代码已写好，先按顺序运行。</p><p>工具的fit保留训练记录，predict输出类别。比较验证时，MinMaxScaler与KNN放在同一流程，只用训练记录学习缩放规则；n_neighbors就是K。</p><div id=\"mlkPythonControls\"></div><div data-mlk-code-slot=\"data\"></div><div data-mlk-code-slot=\"distance\"></div><div data-mlk-code-slot=\"compare\"></div><div data-mlk-code-slot=\"new\"></div><div id=\"mlkReflection\"></div><section class=\"ml-finish\"><h3>学完带走讲义与记录</h3><p>填写并点击“保存这份说明”后，再下载学习记录TXT交给老师。TXT包含题目、学生信息和已保存回答；Notebook保留完整讲义、代码与实际输出。</p><p>无需安装Python，运行资源随网站本地提供。Notebook包含完整讲义、公式、当前代码与真实输出。菜单往返留草稿，刷新重来，最后可下载留存。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-mlk-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-mlk-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reference": {
  "query": {
   "x": 4,
   "y": 5
  },
  "neighbors": [
   {
    "id": 8,
    "x": 3.1,
    "y": 5.1,
    "label": 0,
    "dx": 0.8999999999999999,
    "dy": -0.09999999999999964,
    "distance": 0.9055385138137416
   },
   {
    "id": 9,
    "x": 4.8,
    "y": 5.6,
    "label": 1,
    "dx": -0.7999999999999998,
    "dy": -0.5999999999999996,
    "distance": 0.9999999999999996
   },
   {
    "id": 10,
    "x": 4.4,
    "y": 6.4,
    "label": 1,
    "dx": -0.40000000000000036,
    "dy": -1.4000000000000004,
    "distance": 1.456021977856104
   },
   {
    "id": 11,
    "x": 5.5,
    "y": 4.7,
    "label": 1,
    "dx": -1.5,
    "dy": 0.2999999999999998,
    "distance": 1.5297058540778354
   },
   {
    "id": 4,
    "x": 2.3,
    "y": 4.4,
    "label": 0,
    "dx": 1.7000000000000002,
    "dy": 0.5999999999999996,
    "distance": 1.8027756377319948
   },
   {
    "id": 5,
    "x": 4.2,
    "y": 2.4,
    "label": 0,
    "dx": -0.20000000000000018,
    "dy": 2.6,
    "distance": 2.6076809620810595
   },
   {
    "id": 7,
    "x": 1.7,
    "y": 6.5,
    "label": 0,
    "dx": 2.3,
    "dy": -1.5,
    "distance": 2.745906043549196
   }
  ],
  "votes": [
   {
    "k": 1,
    "mode": "raw",
    "neighbors": [
     {
      "id": 8,
      "x": 3.1,
      "y": 5.1,
      "label": 0,
      "dx": 0.8999999999999999,
      "dy": -0.09999999999999964,
      "distance": 0.9055385138137416
     }
    ],
    "votes": [
     1,
     0
    ],
    "label": 0
   },
   {
    "k": 3,
    "mode": "raw",
    "neighbors": [
     {
      "id": 8,
      "x": 3.1,
      "y": 5.1,
      "label": 0,
      "dx": 0.8999999999999999,
      "dy": -0.09999999999999964,
      "distance": 0.9055385138137416
     },
     {
      "id": 9,
      "x": 4.8,
      "y": 5.6,
      "label": 1,
      "dx": -0.7999999999999998,
      "dy": -0.5999999999999996,
      "distance": 0.9999999999999996
     },
     {
      "id": 10,
      "x": 4.4,
      "y": 6.4,
      "label": 1,
      "dx": -0.40000000000000036,
      "dy": -1.4000000000000004,
      "distance": 1.456021977856104
     }
    ],
    "votes": [
     1,
     2
    ],
    "label": 1
   },
   {
    "k": 5,
    "mode": "raw",
    "neighbors": [
     {
      "id": 8,
      "x": 3.1,
      "y": 5.1,
      "label": 0,
      "dx": 0.8999999999999999,
      "dy": -0.09999999999999964,
      "distance": 0.9055385138137416
     },
     {
      "id": 9,
      "x": 4.8,
      "y": 5.6,
      "label": 1,
      "dx": -0.7999999999999998,
      "dy": -0.5999999999999996,
      "distance": 0.9999999999999996
     },
     {
      "id": 10,
      "x": 4.4,
      "y": 6.4,
      "label": 1,
      "dx": -0.40000000000000036,
      "dy": -1.4000000000000004,
      "distance": 1.456021977856104
     },
     {
      "id": 11,
      "x": 5.5,
      "y": 4.7,
      "label": 1,
      "dx": -1.5,
      "dy": 0.2999999999999998,
      "distance": 1.5297058540778354
     },
     {
      "id": 4,
      "x": 2.3,
      "y": 4.4,
      "label": 0,
      "dx": 1.7000000000000002,
      "dy": 0.5999999999999996,
      "distance": 1.8027756377319948
     }
    ],
    "votes": [
     2,
     3
    ],
    "label": 1
   },
   {
    "k": 7,
    "mode": "raw",
    "neighbors": [
     {
      "id": 8,
      "x": 3.1,
      "y": 5.1,
      "label": 0,
      "dx": 0.8999999999999999,
      "dy": -0.09999999999999964,
      "distance": 0.9055385138137416
     },
     {
      "id": 9,
      "x": 4.8,
      "y": 5.6,
      "label": 1,
      "dx": -0.7999999999999998,
      "dy": -0.5999999999999996,
      "distance": 0.9999999999999996
     },
     {
      "id": 10,
      "x": 4.4,
      "y": 6.4,
      "label": 1,
      "dx": -0.40000000000000036,
      "dy": -1.4000000000000004,
      "distance": 1.456021977856104
     },
     {
      "id": 11,
      "x": 5.5,
      "y": 4.7,
      "label": 1,
      "dx": -1.5,
      "dy": 0.2999999999999998,
      "distance": 1.5297058540778354
     },
     {
      "id": 4,
      "x": 2.3,
      "y": 4.4,
      "label": 0,
      "dx": 1.7000000000000002,
      "dy": 0.5999999999999996,
      "distance": 1.8027756377319948
     },
     {
      "id": 5,
      "x": 4.2,
      "y": 2.4,
      "label": 0,
      "dx": -0.20000000000000018,
      "dy": 2.6,
      "distance": 2.6076809620810595
     },
     {
      "id": 7,
      "x": 1.7,
      "y": 6.5,
      "label": 0,
      "dx": 2.3,
      "dy": -1.5,
      "distance": 2.745906043549196
     }
    ],
    "votes": [
     4,
     3
    ],
    "label": 0
   }
  ],
  "validation": [
   {
    "k": 1,
    "mode": "scaled",
    "correct": 11,
    "total": 12,
    "accuracy": 0.9166666666666666,
    "rows": [
     {
      "id": 1,
      "x": 1.2,
      "y": 2.2,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 2,
      "x": 2.1,
      "y": 3.4,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 3,
      "x": 3.3,
      "y": 2.8,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 4,
      "x": 5.3,
      "y": 2.1,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 5,
      "x": 2,
      "y": 6.3,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 6,
      "x": 3.7,
      "y": 4.6,
      "label": 1,
      "prediction": 0
     },
     {
      "id": 7,
      "x": 4.1,
      "y": 5.5,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 8,
      "x": 4.9,
      "y": 6.1,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 9,
      "x": 6.4,
      "y": 5.1,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 10,
      "x": 7.2,
      "y": 7.1,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 11,
      "x": 8.4,
      "y": 6.3,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 12,
      "x": 5.9,
      "y": 8.1,
      "label": 1,
      "prediction": 1
     }
    ]
   },
   {
    "k": 3,
    "mode": "scaled",
    "correct": 11,
    "total": 12,
    "accuracy": 0.9166666666666666,
    "rows": [
     {
      "id": 1,
      "x": 1.2,
      "y": 2.2,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 2,
      "x": 2.1,
      "y": 3.4,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 3,
      "x": 3.3,
      "y": 2.8,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 4,
      "x": 5.3,
      "y": 2.1,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 5,
      "x": 2,
      "y": 6.3,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 6,
      "x": 3.7,
      "y": 4.6,
      "label": 1,
      "prediction": 0
     },
     {
      "id": 7,
      "x": 4.1,
      "y": 5.5,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 8,
      "x": 4.9,
      "y": 6.1,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 9,
      "x": 6.4,
      "y": 5.1,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 10,
      "x": 7.2,
      "y": 7.1,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 11,
      "x": 8.4,
      "y": 6.3,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 12,
      "x": 5.9,
      "y": 8.1,
      "label": 1,
      "prediction": 1
     }
    ]
   },
   {
    "k": 5,
    "mode": "scaled",
    "correct": 12,
    "total": 12,
    "accuracy": 1,
    "rows": [
     {
      "id": 1,
      "x": 1.2,
      "y": 2.2,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 2,
      "x": 2.1,
      "y": 3.4,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 3,
      "x": 3.3,
      "y": 2.8,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 4,
      "x": 5.3,
      "y": 2.1,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 5,
      "x": 2,
      "y": 6.3,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 6,
      "x": 3.7,
      "y": 4.6,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 7,
      "x": 4.1,
      "y": 5.5,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 8,
      "x": 4.9,
      "y": 6.1,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 9,
      "x": 6.4,
      "y": 5.1,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 10,
      "x": 7.2,
      "y": 7.1,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 11,
      "x": 8.4,
      "y": 6.3,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 12,
      "x": 5.9,
      "y": 8.1,
      "label": 1,
      "prediction": 1
     }
    ]
   },
   {
    "k": 7,
    "mode": "scaled",
    "correct": 11,
    "total": 12,
    "accuracy": 0.9166666666666666,
    "rows": [
     {
      "id": 1,
      "x": 1.2,
      "y": 2.2,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 2,
      "x": 2.1,
      "y": 3.4,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 3,
      "x": 3.3,
      "y": 2.8,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 4,
      "x": 5.3,
      "y": 2.1,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 5,
      "x": 2,
      "y": 6.3,
      "label": 0,
      "prediction": 0
     },
     {
      "id": 6,
      "x": 3.7,
      "y": 4.6,
      "label": 1,
      "prediction": 0
     },
     {
      "id": 7,
      "x": 4.1,
      "y": 5.5,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 8,
      "x": 4.9,
      "y": 6.1,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 9,
      "x": 6.4,
      "y": 5.1,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 10,
      "x": 7.2,
      "y": 7.1,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 11,
      "x": 8.4,
      "y": 6.3,
      "label": 1,
      "prediction": 1
     },
     {
      "id": 12,
      "x": 5.9,
      "y": 8.1,
      "label": 1,
      "prediction": 1
     }
    ]
   }
  ]
 },
 "reflection": {
  "question": "第1题 · 先算距离再投票：新植物Q=(4,5)。已知最近三条训练记录为8号(3.1,5.1)、类别0；9号(4.8,5.6)、类别1；10号(4.4,6.4)、类别1。请算三条距离的平方并排序，给出K=1和K=3的预测。K=3的1类票数比例能否直接当作现实中需要浇水的真实概率？",
  "application": "第2题 · 换刻度会怎样：Q=(4.5,3.5)，比较5号(4.2,2.4)和10号(4.4,6.4)。请算原刻度的两个距离平方，再把所有记录和Q的第一项都乘10后重算。哪个更近是否改变？请解释原因，并说明缩放规则为什么只用训练数据确定。",
  "reason": "第3题 · K怎样选：按同一训练范围缩放后，同一12条验证记录上，K=1、3、5、7分别判对11、11、12、11条。你会选哪个候选K，依据是什么？验证全对是否说明以后一直全对？只看某一个新点的预测，能否证明某个K最好？选定后正式验收还需要什么？"
 },
 "number": 8,
 "title": "KNN：向邻居请教"
}));
