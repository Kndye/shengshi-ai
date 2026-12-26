'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.MLTreeContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 准备同一份训练、验证数据",
   "requires": [],
   "task": "运行，核对24条训练、18条验证。",
   "explain": "每行依次是甜度、硬度、类别。X是前两列输入，labels是类别；astype(int)转成整数0/1。X_valid、y_valid另用于检查。DecisionTreeClassifier是工具，export_text把树写成可读的判断规则。",
   "code": "import numpy as np\nfrom sklearn.tree import DecisionTreeClassifier, export_text\ntrain = np.array([[1,2,0],[2,3,0],[3,1,0],[4,2.5,0],[5,1.5,0],[6,2,0],[7,1,0],[8,2.5,0],[9,1.5,0],[1.5,5,0],[3.5,4.5,0],[4.5,5.5,0],[6,4.5,1],[7,5.5,1],[8,4,1],[9,6,1],[1,7.5,1],[2.5,8.5,1],[4,7,1],[5,9,1],[6.5,7.5,1],[8,8.5,1],[9,9,1],[2.8,1.8,1]])\nvalid = np.array([[1.2,1.4,0],[2.6,2.4,0],[3.2,1.8,0],[4.7,2.8,0],[6.2,1.2,0],[8.8,2.2,0],[1.8,4.2,0],[4.2,5.2,0],[5.1,4.8,0],[5.8,4.2,1],[7.2,4.8,1],[8.7,5.3,1],[1.4,7.2,1],[3.3,8.1,1],[4.8,7.6,1],[6.8,8.2,1],[8.3,7.1,1],[9.2,8.8,1]])\nX, labels = train[:, :2], train[:, 2].astype(int)\nX_valid, y_valid = valid[:, :2], valid[:, 2].astype(int)\nprint(\"训练 / 验证条数：\", len(train), len(valid))"
  },
  {
   "id": "split",
   "chapter": 4,
   "title": "② 核对硬度切分的加权基尼",
   "requires": [
    "data"
   ],
   "task": "先运行；把threshold=5.75改为3.5，只重跑本格，和02参考表比较。",
   "explain": "第0列甜度、第1列硬度。mask选左组，~mask选右组；bincount数苹果/橙子。先求每组两类比例，再平方相加。mask.mean()是左组占比，~mask同理。空组不允许切分。",
   "code": "feature, threshold = 1, 5.75\nmask = X[:, feature] <= threshold\nif not mask.any() or mask.all():\n    raise ValueError(\"切分后两边都需有样本\")\nleft, right = np.bincount(labels[mask], minlength=2), np.bincount(labels[~mask], minlength=2)\ng_left = 1 - np.sum((left / left.sum()) ** 2)\ng_right = 1 - np.sum((right / right.sum()) ** 2)\nweighted = mask.mean() * g_left + (~mask).mean() * g_right\nbefore = 1 - np.sum((np.bincount(labels, minlength=2) / len(labels)) ** 2)\nprint(\"左组 / 右组的苹果、橙子：\", left, right)\nprint(\"左基尼 / 右基尼 / 加权后 / 下降：\", g_left, g_right, weighted, before - weighted)"
  },
  {
   "id": "train",
   "chapter": 4,
   "title": "③ 让工具找问题，读懂规则",
   "requires": [
    "data"
   ],
   "task": "先运行max_depth=3；修改new_fruit的两个数，只重跑本格查看新水果。",
   "explain": "fit只使用训练记录找切分。max_depth限制最多问几次；random_state固定重复结果。export_text中<=走左分支、>走右分支；class是叶子类别。新水果没有真实标签，只预测，不算准确率。",
   "code": "max_depth = 3\nif not isinstance(max_depth, int) or not 1 <= max_depth <= 4:\n    raise ValueError(\"最大深度需为1到4的整数\")\nmodel = DecisionTreeClassifier(max_depth=max_depth, criterion=\"gini\", random_state=0).fit(X, labels)\nprint(export_text(model, feature_names=[\"甜度\", \"硬度\"]))\nprint(\"实际深度 / 叶子数：\", model.get_depth(), model.get_n_leaves())\nnew_fruit = np.array([[6.2, 4.8]])\nprint(\"新水果预测（0苹果、1橙子）：\", int(model.predict(new_fruit)[0]))"
  },
  {
   "id": "compare",
   "chapter": 4,
   "title": "④ 固定数据，比较最大深度",
   "requires": [
    "data"
   ],
   "task": "运行，比较深度1～4的训练、验证正确条数。",
   "explain": "每次从同一24条重新找切分，再用同一18条验证。predict输出类别，与真实标签比较后sum数正确条数。本格独立比较，不改③的模型；验证没有参与fit。",
   "code": "for depth in [1, 2, 3, 4]:\n    tree = DecisionTreeClassifier(max_depth=depth, criterion=\"gini\", random_state=0).fit(X, labels)\n    train_correct = int((tree.predict(X) == labels).sum())\n    valid_correct = int((tree.predict(X_valid) == y_valid).sum())\n    print(\"最大深度 / 训练正确 / 验证正确：\", depth, train_correct, \"/\", len(labels), valid_correct, \"/\", len(y_valid))"
  }
 ],
 "chapters": [
  {
   "title": "决策树，就是把判断拆成一个个问题",
   "short": "问题与数据",
   "duration": "6分钟",
   "html": "<p class=\"ml-lead\">判断一颗水果，不一次算出复杂分数，而是按顺序问“硬度是否不超过某个值”“甜度是否不超过某个值”，最后走到一个类别。</p><p>本课有24条模拟训练记录，用来找问题；另18条验证记录，只用于检查。每条有甜度、硬度两个输入，类别0为苹果、1为橙子。训练中两类各12条。</p><details class=\"ml-deeper\" id=\"mlt12TrainRecords\"><summary>查看完整24条训练记录</summary><p>用于计算基尼、寻找切分。甜度、硬度均为0～10分；类别0是苹果，1是橙子。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>甜度</th><th>硬度</th><th>真实类别</th></tr></thead><tbody><tr><td>1</td><td>1</td><td>2</td><td>0 · 苹果</td></tr><tr><td>2</td><td>2</td><td>3</td><td>0 · 苹果</td></tr><tr><td>3</td><td>3</td><td>1</td><td>0 · 苹果</td></tr><tr><td>4</td><td>4</td><td>2.5</td><td>0 · 苹果</td></tr><tr><td>5</td><td>5</td><td>1.5</td><td>0 · 苹果</td></tr><tr><td>6</td><td>6</td><td>2</td><td>0 · 苹果</td></tr><tr><td>7</td><td>7</td><td>1</td><td>0 · 苹果</td></tr><tr><td>8</td><td>8</td><td>2.5</td><td>0 · 苹果</td></tr><tr><td>9</td><td>9</td><td>1.5</td><td>0 · 苹果</td></tr><tr><td>10</td><td>1.5</td><td>5</td><td>0 · 苹果</td></tr><tr><td>11</td><td>3.5</td><td>4.5</td><td>0 · 苹果</td></tr><tr><td>12</td><td>4.5</td><td>5.5</td><td>0 · 苹果</td></tr><tr><td>13</td><td>6</td><td>4.5</td><td>1 · 橙子</td></tr><tr><td>14</td><td>7</td><td>5.5</td><td>1 · 橙子</td></tr><tr><td>15</td><td>8</td><td>4</td><td>1 · 橙子</td></tr><tr><td>16</td><td>9</td><td>6</td><td>1 · 橙子</td></tr><tr><td>17</td><td>1</td><td>7.5</td><td>1 · 橙子</td></tr><tr><td>18</td><td>2.5</td><td>8.5</td><td>1 · 橙子</td></tr><tr><td>19</td><td>4</td><td>7</td><td>1 · 橙子</td></tr><tr><td>20</td><td>5</td><td>9</td><td>1 · 橙子</td></tr><tr><td>21</td><td>6.5</td><td>7.5</td><td>1 · 橙子</td></tr><tr><td>22</td><td>8</td><td>8.5</td><td>1 · 橙子</td></tr><tr><td>23</td><td>9</td><td>9</td><td>1 · 橙子</td></tr><tr><td>24</td><td>2.8</td><td>1.8</td><td>1 · 橙子</td></tr></tbody></table></div></details><details class=\"ml-deeper\" id=\"mlt12ValidationRecords\"><summary>查看完整18条验证记录</summary><p>不参与寻找切分；编号101～118。甜度、硬度均为0～10分；类别0是苹果，1是橙子。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>甜度</th><th>硬度</th><th>真实类别</th></tr></thead><tbody><tr><td>101</td><td>1.2</td><td>1.4</td><td>0 · 苹果</td></tr><tr><td>102</td><td>2.6</td><td>2.4</td><td>0 · 苹果</td></tr><tr><td>103</td><td>3.2</td><td>1.8</td><td>0 · 苹果</td></tr><tr><td>104</td><td>4.7</td><td>2.8</td><td>0 · 苹果</td></tr><tr><td>105</td><td>6.2</td><td>1.2</td><td>0 · 苹果</td></tr><tr><td>106</td><td>8.8</td><td>2.2</td><td>0 · 苹果</td></tr><tr><td>107</td><td>1.8</td><td>4.2</td><td>0 · 苹果</td></tr><tr><td>108</td><td>4.2</td><td>5.2</td><td>0 · 苹果</td></tr><tr><td>109</td><td>5.1</td><td>4.8</td><td>0 · 苹果</td></tr><tr><td>110</td><td>5.8</td><td>4.2</td><td>1 · 橙子</td></tr><tr><td>111</td><td>7.2</td><td>4.8</td><td>1 · 橙子</td></tr><tr><td>112</td><td>8.7</td><td>5.3</td><td>1 · 橙子</td></tr><tr><td>113</td><td>1.4</td><td>7.2</td><td>1 · 橙子</td></tr><tr><td>114</td><td>3.3</td><td>8.1</td><td>1 · 橙子</td></tr><tr><td>115</td><td>4.8</td><td>7.6</td><td>1 · 橙子</td></tr><tr><td>116</td><td>6.8</td><td>8.2</td><td>1 · 橙子</td></tr><tr><td>117</td><td>8.3</td><td>7.1</td><td>1 · 橙子</td></tr><tr><td>118</td><td>9.2</td><td>8.8</td><td>1 · 橙子</td></tr></tbody></table></div></details><p>例如13号记录是甜度6、硬度4.5的橙子。一个问题“硬度≤5.75？”会把它分到回答“是”的一组，再继续问。问题所在的位置叫<b>节点</b>，回答形成<b>分支</b>，最后给出类别的终点叫<b>叶子</b>；最开始的节点叫<b>根</b>。</p><div class=\"ml-note\">这里的分数、类别都是课堂模拟。树学习的是数据中的判断规则，不是水果鉴定标准。训练通过比较切分来找问题，不需要学习率或梯度下降轮次。</div>"
  },
  {
   "title": "哪一个问题更好？从基尼值一步步算",
   "short": "推导最佳切分",
   "duration": "14分钟",
   "html": "<p class=\"ml-lead\">好问题能把混在一起的类别分得更清楚。先给“混杂程度”一个数，再比较提问前后下降多少。</p><h3>1. 基尼值为什么是1减去两个平方？</h3><p>设一组苹果比例p₀、橙子比例p₁，两者相加为1。按这组类别比例<b>独立抽两次</b>（可理解为放回抽样），两次同为苹果的概率p₀×p₀，同为橙子p₁×p₁。两种情况不重叠，因此：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}P(\\text{同类})&amp;=p_0^2+p_1^2\\\\G=P(\\text{不同类})&amp;=1-p_0^2-p_1^2\\end{aligned}\">\\begin{aligned}P(\\text{同类})&amp;=p_0^2+p_1^2\\\\G=P(\\text{不同类})&amp;=1-p_0^2-p_1^2\\end{aligned}</div><p>这个G叫基尼不纯度，简称基尼值。全是苹果时p₀=1、p₁=0，G=0；两类各一半时G=1−0.5²−0.5²=0.5。它描述节点混杂程度，不是整棵树预测的错误率。</p><details class=\"ml-deeper\"><summary>为什么二分类的基尼值最多是0.5？</summary><p>把p₁=1−p₀代入，展开，再配成平方：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}G&amp;=1-p_0^2-(1-p_0)^2\\\\&amp;=2p_0-2p_0^2\\\\&amp;=\\frac12-2(p_0-\\frac12)^2\\end{aligned}\">\\begin{aligned}G&amp;=1-p_0^2-(1-p_0)^2\\\\&amp;=2p_0-2p_0^2\\\\&amp;=\\frac12-2(p_0-\\frac12)^2\\end{aligned}</div><p>平方非负，减去它后最多为0.5；p₀=0.5时达到最大。多分类同理是1减去各类比例平方之和，最大值不再固定为0.5。</p></details><h3>2. 切成两组，为什么还要加权？</h3><p>用“硬度≤5.75”切分24条：左组16条，12苹果、4橙子；右组8条，全是橙子。两组分别计算：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}G_L&amp;=1-(\\frac{12}{16})^2-(\\frac4{16})^2\\\\&amp;=1-0.5625-0.0625=0.375\\\\G_R&amp;=1-(\\frac08)^2-(\\frac88)^2=0\\end{aligned}\">\\begin{aligned}G_L&amp;=1-(\\frac{12}{16})^2-(\\frac4{16})^2\\\\&amp;=1-0.5625-0.0625=0.375\\\\G_R&amp;=1-(\\frac08)^2-(\\frac88)^2=0\\end{aligned}</div><p>L/R表示左/右。如果随机看一条训练记录，有16/24机会落左组、8/24落右组。切分后的混杂程度，应按这些占比平均；不能把大小不同的两组各算一半：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}G_{\\rm 后}&amp;=\\frac{N_L}{N}G_L+\\frac{N_R}{N}G_R\\\\&amp;=\\frac{16}{24}\\times0.375+\\frac8{24}\\times0=0.25\\\\\\Delta G&amp;=G_{\\rm 前}-G_{\\rm 后}\\\\&amp;=0.5-0.25=0.25\\end{aligned}\">\\begin{aligned}G_{\\rm 后}&amp;=\\frac{N_L}{N}G_L+\\frac{N_R}{N}G_R\\\\&amp;=\\frac{16}{24}\\times0.375+\\frac8{24}\\times0=0.25\\\\\\Delta G&amp;=G_{\\rm 前}-G_{\\rm 后}\\\\&amp;=0.5-0.25=0.25\\end{aligned}</div><p>N是当前节点的条数，Nᴸ、Nᴿ是分组条数；ΔG读“基尼下降”。同一节点G前固定，因此选G后最小，就等于选下降最多的问题。</p><h3>3. 程序怎样比较所有问题？</h3><p>分别把甜度、硬度的不同取值从小到大排列，取相邻值的中点当候选门槛。例如硬度5.5与6之间：</p><div class=\"ml-math\" data-tex=\"t=\\frac{5.5+6}{2}=5.75\">t=\\frac{5.5+6}{2}=5.75</div><p>只要没有样本跨过门槛，两值之间的其他位置分组相同，不必每个小数都试。本课所有候选比较后，根节点最好的问题是硬度≤5.75。下面列出两个硬度候选和甜度中最好的候选：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>候选问题</th><th>左组 苹果/橙子</th><th>右组 苹果/橙子</th><th>加权基尼G后</th></tr></thead><tbody><tr><td>硬度≤5.75</td><td>12 / 4</td><td>0 / 8</td><td>0.250000</td></tr><tr><td>硬度≤3.5</td><td>9 / 1</td><td>3 / 11</td><td>0.271429</td></tr><tr><td>甜度≤6.25</td><td>9 / 6</td><td>3 / 6</td><td>0.466667</td></tr></tbody></table></div><p>决策树每个节点只挑当前最好的问题，再对各分支重复；这叫贪心选择，不是提前穷举所有整棵树，所以不能保证全局最优。</p>"
  },
  {
   "title": "继续追问，再沿分支走到叶子",
   "short": "树的生长与路径",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">根节点选好后，只用各分支自己的记录继续找问题。判断新记录时，只沿回答对应的分支走，不重新训练。</p><p>根先问硬度≤5.75；回答“是”的16条还混杂，再问硬度≤3.5；其中硬度较高的6条有3苹果、3橙子，问甜度≤5.25后恰好分开。超过5.75的8条全是橙子，已经纯净，可以停止。</p><div id=\"mlt12TreeVisual\" data-mlt12-visual-slot=\"tree\"></div><h3>13号记录怎样走？</h3><p>甜度6、硬度4.5，真实标签为橙子。固定深度3的树，按以下顺序判断：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>次序</th><th>问题与代入</th><th>回答</th><th>去向</th></tr></thead><tbody><tr><td>1</td><td>硬度4.5≤5.75</td><td>是</td><td>到左分支</td></tr><tr><td>2</td><td>硬度4.5≤3.5</td><td>否</td><td>到右分支</td></tr><tr><td>3</td><td>甜度6≤5.25</td><td>否</td><td>到右侧叶子</td></tr></tbody></table></div><p>最终叶子有0苹果、3橙子，预测橙子。这里检查的是一条训练记录，走对它不代表对新数据都正确。</p><h3>什么时候不再追问？</h3><p>节点已纯、达到最大深度、没有有效改善，都会停止。本课根的深度记0，最大深度3表示一条路径最多问3次；叶子按训练多数类判断，同票固定选苹果。叶子可能仍混杂，例如深度3有一片叶子含2苹果、1橙子，仍预测苹果。</p>"
  },
  {
   "title": "树越深，为什么不一定越好？",
   "short": "深度与验证",
   "duration": "7分钟",
   "html": "<p class=\"ml-lead\">问得更多可以记住训练中的例外，却不保证新记录判断更准。看训练成绩的同时，也要看固定验证。</p><p>每个方案都从同一24条训练记录重新找切分，只改最大深度；再检查同一18条验证，结果如下。它是默认代码的参考结果，不随你编辑代码改变：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>最大深度</th><th>叶子数</th><th>训练正确</th><th>验证正确</th></tr></thead><tbody><tr><td>1</td><td>2</td><td>20/24</td><td>15/18</td></tr><tr><td>2</td><td>3</td><td>20/24</td><td>15/18</td></tr><tr><td>3</td><td>5</td><td>23/24</td><td>18/18</td></tr><tr><td>4</td><td>6</td><td>24/24</td><td>17/18</td></tr></tbody></table></div><p>深度3到4，训练从23/24提高到24/24，验证却从18/18降为17/18。24号橙子夹在一片苹果附近，更深的树能单独记住它，也可能把附近新点误判。</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\text{训练准确率（深度3）}&amp;=\\frac{23}{24}\\approx95.8\\%\\\\\\text{验证准确率（深度4）}&amp;=\\frac{17}{18}\\approx94.4\\%\\end{aligned}\">\\begin{aligned}\\text{训练准确率（深度3）}&amp;=\\frac{23}{24}\\approx95.8\\%\\\\\\text{验证准确率（深度4）}&amp;=\\frac{17}{18}\\approx94.4\\%\\end{aligned}</div><p>这份验证支持选深度3，但18/18只是这批小验证的成绩，不是现实中永远100%。验证用于比较深度，最后正式验收还需另留独立测试；本课没有独立测试。</p><details class=\"ml-deeper\"><summary>深度是不是唯一的控制方式？</summary><p>不是。也可以要求叶子至少有若干样本，或在树长好后剪枝；它们都是限制模型复杂度的办法。本课只比较深度，其他设置一致，不同时堆很多参数。</p></details>"
  },
  {
   "title": "四格短Python，核对这份讲义",
   "short": "用代码核对",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">准备数据 → 手算切分 → 找规则并预测 → 比较深度。代码已写好，先按顺序运行，再只改一个值。</p><p>不用手写整棵树的算法或绘图函数。工具可能对完全同分的候选采用不同约定；本页演示同分按甜度优先、门槛较小优先，代码random_state固定工具结果。不能仅凭节点编号判断是不是同一规则。</p><div id=\"mlt12PythonControls\"></div><div data-mlt12-code-slot=\"data\"></div><div data-mlt12-code-slot=\"split\"></div><div data-mlt12-code-slot=\"train\"></div><div data-mlt12-code-slot=\"compare\"></div><div id=\"mlt12Reflection\"></div><section class=\"ml-finish\"><h3>学完带走讲义与记录</h3><p>填写并点击“保存这份说明”后，再下载学习记录TXT交给老师。TXT包含题目、学生信息和已保存回答；Notebook保留完整讲义、代码与实际输出。</p><p>客户端无需安装Python，资源随网站本地提供。Notebook含完整正文、推导、训练/验证表、动画状态、当前代码与真实输出。菜单往返留草稿，刷新重来；需要留存请下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-mlt12-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-mlt12-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reference": {
  "best": {
   "feature": "y",
   "threshold": 5.75,
   "left": [
    {
     "id": 1,
     "x": 1,
     "y": 2,
     "label": 0
    },
    {
     "id": 2,
     "x": 2,
     "y": 3,
     "label": 0
    },
    {
     "id": 3,
     "x": 3,
     "y": 1,
     "label": 0
    },
    {
     "id": 4,
     "x": 4,
     "y": 2.5,
     "label": 0
    },
    {
     "id": 5,
     "x": 5,
     "y": 1.5,
     "label": 0
    },
    {
     "id": 6,
     "x": 6,
     "y": 2,
     "label": 0
    },
    {
     "id": 7,
     "x": 7,
     "y": 1,
     "label": 0
    },
    {
     "id": 8,
     "x": 8,
     "y": 2.5,
     "label": 0
    },
    {
     "id": 9,
     "x": 9,
     "y": 1.5,
     "label": 0
    },
    {
     "id": 10,
     "x": 1.5,
     "y": 5,
     "label": 0
    },
    {
     "id": 11,
     "x": 3.5,
     "y": 4.5,
     "label": 0
    },
    {
     "id": 12,
     "x": 4.5,
     "y": 5.5,
     "label": 0
    },
    {
     "id": 13,
     "x": 6,
     "y": 4.5,
     "label": 1
    },
    {
     "id": 14,
     "x": 7,
     "y": 5.5,
     "label": 1
    },
    {
     "id": 15,
     "x": 8,
     "y": 4,
     "label": 1
    },
    {
     "id": 24,
     "x": 2.8,
     "y": 1.8,
     "label": 1
    }
   ],
   "right": [
    {
     "id": 16,
     "x": 9,
     "y": 6,
     "label": 1
    },
    {
     "id": 17,
     "x": 1,
     "y": 7.5,
     "label": 1
    },
    {
     "id": 18,
     "x": 2.5,
     "y": 8.5,
     "label": 1
    },
    {
     "id": 19,
     "x": 4,
     "y": 7,
     "label": 1
    },
    {
     "id": 20,
     "x": 5,
     "y": 9,
     "label": 1
    },
    {
     "id": 21,
     "x": 6.5,
     "y": 7.5,
     "label": 1
    },
    {
     "id": 22,
     "x": 8,
     "y": 8.5,
     "label": 1
    },
    {
     "id": 23,
     "x": 9,
     "y": 9,
     "label": 1
    }
   ],
   "before": 0.5,
   "weighted": 0.25,
   "gain": 0.25
  },
  "bestSweetness": {
   "feature": "x",
   "threshold": 6.25,
   "left": [
    {
     "id": 1,
     "x": 1,
     "y": 2,
     "label": 0
    },
    {
     "id": 2,
     "x": 2,
     "y": 3,
     "label": 0
    },
    {
     "id": 3,
     "x": 3,
     "y": 1,
     "label": 0
    },
    {
     "id": 4,
     "x": 4,
     "y": 2.5,
     "label": 0
    },
    {
     "id": 5,
     "x": 5,
     "y": 1.5,
     "label": 0
    },
    {
     "id": 6,
     "x": 6,
     "y": 2,
     "label": 0
    },
    {
     "id": 10,
     "x": 1.5,
     "y": 5,
     "label": 0
    },
    {
     "id": 11,
     "x": 3.5,
     "y": 4.5,
     "label": 0
    },
    {
     "id": 12,
     "x": 4.5,
     "y": 5.5,
     "label": 0
    },
    {
     "id": 13,
     "x": 6,
     "y": 4.5,
     "label": 1
    },
    {
     "id": 17,
     "x": 1,
     "y": 7.5,
     "label": 1
    },
    {
     "id": 18,
     "x": 2.5,
     "y": 8.5,
     "label": 1
    },
    {
     "id": 19,
     "x": 4,
     "y": 7,
     "label": 1
    },
    {
     "id": 20,
     "x": 5,
     "y": 9,
     "label": 1
    },
    {
     "id": 24,
     "x": 2.8,
     "y": 1.8,
     "label": 1
    }
   ],
   "right": [
    {
     "id": 7,
     "x": 7,
     "y": 1,
     "label": 0
    },
    {
     "id": 8,
     "x": 8,
     "y": 2.5,
     "label": 0
    },
    {
     "id": 9,
     "x": 9,
     "y": 1.5,
     "label": 0
    },
    {
     "id": 14,
     "x": 7,
     "y": 5.5,
     "label": 1
    },
    {
     "id": 15,
     "x": 8,
     "y": 4,
     "label": 1
    },
    {
     "id": 16,
     "x": 9,
     "y": 6,
     "label": 1
    },
    {
     "id": 21,
     "x": 6.5,
     "y": 7.5,
     "label": 1
    },
    {
     "id": 22,
     "x": 8,
     "y": 8.5,
     "label": 1
    },
    {
     "id": 23,
     "x": 9,
     "y": 9,
     "label": 1
    }
   ],
   "before": 0.5,
   "weighted": 0.4666666666666666,
   "gain": 0.03333333333333338
  },
  "model": {
   "maxDepth": 3,
   "root": {
    "id": 1,
    "depth": 0,
    "n": 24,
    "counts": [
     12,
     12
    ],
    "prediction": 0,
    "gini": 0.5,
    "ids": [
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
     23,
     24
    ],
    "leaf": false,
    "feature": "y",
    "threshold": 5.75,
    "gain": 0.25,
    "weighted": 0.25,
    "left": {
     "id": 2,
     "depth": 1,
     "n": 16,
     "counts": [
      12,
      4
     ],
     "prediction": 0,
     "gini": 0.375,
     "ids": [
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
      24
     ],
     "leaf": false,
     "feature": "y",
     "threshold": 3.5,
     "gain": 0.07500000000000007,
     "weighted": 0.29999999999999993,
     "left": {
      "id": 3,
      "depth": 2,
      "n": 10,
      "counts": [
       9,
       1
      ],
      "prediction": 0,
      "gini": 0.17999999999999994,
      "ids": [
       1,
       2,
       3,
       4,
       5,
       6,
       7,
       8,
       9,
       24
      ],
      "leaf": false,
      "feature": "x",
      "threshold": 2.9,
      "gain": 0.04666666666666658,
      "weighted": 0.13333333333333336,
      "left": {
       "id": 4,
       "depth": 3,
       "n": 3,
       "counts": [
        2,
        1
       ],
       "prediction": 0,
       "gini": 0.4444444444444445,
       "ids": [
        1,
        2,
        24
       ],
       "leaf": true
      },
      "right": {
       "id": 5,
       "depth": 3,
       "n": 7,
       "counts": [
        7,
        0
       ],
       "prediction": 0,
       "gini": 0,
       "ids": [
        3,
        4,
        5,
        6,
        7,
        8,
        9
       ],
       "leaf": true
      }
     },
     "right": {
      "id": 6,
      "depth": 2,
      "n": 6,
      "counts": [
       3,
       3
      ],
      "prediction": 0,
      "gini": 0.5,
      "ids": [
       10,
       11,
       12,
       13,
       14,
       15
      ],
      "leaf": false,
      "feature": "x",
      "threshold": 5.25,
      "gain": 0.5,
      "weighted": 0,
      "left": {
       "id": 7,
       "depth": 3,
       "n": 3,
       "counts": [
        3,
        0
       ],
       "prediction": 0,
       "gini": 0,
       "ids": [
        10,
        11,
        12
       ],
       "leaf": true
      },
      "right": {
       "id": 8,
       "depth": 3,
       "n": 3,
       "counts": [
        0,
        3
       ],
       "prediction": 1,
       "gini": 0,
       "ids": [
        13,
        14,
        15
       ],
       "leaf": true
      }
     }
    },
    "right": {
     "id": 9,
     "depth": 1,
     "n": 8,
     "counts": [
      0,
      8
     ],
     "prediction": 1,
     "gini": 0,
     "ids": [
      16,
      17,
      18,
      19,
      20,
      21,
      22,
      23
     ],
     "leaf": true
    }
   },
   "nodes": 9,
   "leaves": 5,
   "depth": 3
  },
  "comparison": [
   {
    "depth": 1,
    "leaves": 2,
    "training": {
     "n": 24,
     "correct": 20,
     "accuracy": 0.8333333333333334,
     "rows": [
      {
       "id": 1,
       "x": 1,
       "y": 2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 2,
       "x": 2,
       "y": 3,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 3,
       "x": 3,
       "y": 1,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 4,
       "x": 4,
       "y": 2.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 5,
       "x": 5,
       "y": 1.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 6,
       "x": 6,
       "y": 2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 7,
       "x": 7,
       "y": 1,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 8,
       "x": 8,
       "y": 2.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 9,
       "x": 9,
       "y": 1.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 10,
       "x": 1.5,
       "y": 5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 11,
       "x": 3.5,
       "y": 4.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 12,
       "x": 4.5,
       "y": 5.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 13,
       "x": 6,
       "y": 4.5,
       "label": 1,
       "prediction": 0
      },
      {
       "id": 14,
       "x": 7,
       "y": 5.5,
       "label": 1,
       "prediction": 0
      },
      {
       "id": 15,
       "x": 8,
       "y": 4,
       "label": 1,
       "prediction": 0
      },
      {
       "id": 16,
       "x": 9,
       "y": 6,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 17,
       "x": 1,
       "y": 7.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 18,
       "x": 2.5,
       "y": 8.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 19,
       "x": 4,
       "y": 7,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 20,
       "x": 5,
       "y": 9,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 21,
       "x": 6.5,
       "y": 7.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 22,
       "x": 8,
       "y": 8.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 23,
       "x": 9,
       "y": 9,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 24,
       "x": 2.8,
       "y": 1.8,
       "label": 1,
       "prediction": 0
      }
     ]
    },
    "validation": {
     "n": 18,
     "correct": 15,
     "accuracy": 0.8333333333333334,
     "rows": [
      {
       "id": 101,
       "x": 1.2,
       "y": 1.4,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 102,
       "x": 2.6,
       "y": 2.4,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 103,
       "x": 3.2,
       "y": 1.8,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 104,
       "x": 4.7,
       "y": 2.8,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 105,
       "x": 6.2,
       "y": 1.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 106,
       "x": 8.8,
       "y": 2.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 107,
       "x": 1.8,
       "y": 4.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 108,
       "x": 4.2,
       "y": 5.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 109,
       "x": 5.1,
       "y": 4.8,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 110,
       "x": 5.8,
       "y": 4.2,
       "label": 1,
       "prediction": 0
      },
      {
       "id": 111,
       "x": 7.2,
       "y": 4.8,
       "label": 1,
       "prediction": 0
      },
      {
       "id": 112,
       "x": 8.7,
       "y": 5.3,
       "label": 1,
       "prediction": 0
      },
      {
       "id": 113,
       "x": 1.4,
       "y": 7.2,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 114,
       "x": 3.3,
       "y": 8.1,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 115,
       "x": 4.8,
       "y": 7.6,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 116,
       "x": 6.8,
       "y": 8.2,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 117,
       "x": 8.3,
       "y": 7.1,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 118,
       "x": 9.2,
       "y": 8.8,
       "label": 1,
       "prediction": 1
      }
     ]
    }
   },
   {
    "depth": 2,
    "leaves": 3,
    "training": {
     "n": 24,
     "correct": 20,
     "accuracy": 0.8333333333333334,
     "rows": [
      {
       "id": 1,
       "x": 1,
       "y": 2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 2,
       "x": 2,
       "y": 3,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 3,
       "x": 3,
       "y": 1,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 4,
       "x": 4,
       "y": 2.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 5,
       "x": 5,
       "y": 1.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 6,
       "x": 6,
       "y": 2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 7,
       "x": 7,
       "y": 1,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 8,
       "x": 8,
       "y": 2.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 9,
       "x": 9,
       "y": 1.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 10,
       "x": 1.5,
       "y": 5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 11,
       "x": 3.5,
       "y": 4.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 12,
       "x": 4.5,
       "y": 5.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 13,
       "x": 6,
       "y": 4.5,
       "label": 1,
       "prediction": 0
      },
      {
       "id": 14,
       "x": 7,
       "y": 5.5,
       "label": 1,
       "prediction": 0
      },
      {
       "id": 15,
       "x": 8,
       "y": 4,
       "label": 1,
       "prediction": 0
      },
      {
       "id": 16,
       "x": 9,
       "y": 6,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 17,
       "x": 1,
       "y": 7.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 18,
       "x": 2.5,
       "y": 8.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 19,
       "x": 4,
       "y": 7,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 20,
       "x": 5,
       "y": 9,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 21,
       "x": 6.5,
       "y": 7.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 22,
       "x": 8,
       "y": 8.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 23,
       "x": 9,
       "y": 9,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 24,
       "x": 2.8,
       "y": 1.8,
       "label": 1,
       "prediction": 0
      }
     ]
    },
    "validation": {
     "n": 18,
     "correct": 15,
     "accuracy": 0.8333333333333334,
     "rows": [
      {
       "id": 101,
       "x": 1.2,
       "y": 1.4,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 102,
       "x": 2.6,
       "y": 2.4,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 103,
       "x": 3.2,
       "y": 1.8,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 104,
       "x": 4.7,
       "y": 2.8,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 105,
       "x": 6.2,
       "y": 1.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 106,
       "x": 8.8,
       "y": 2.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 107,
       "x": 1.8,
       "y": 4.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 108,
       "x": 4.2,
       "y": 5.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 109,
       "x": 5.1,
       "y": 4.8,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 110,
       "x": 5.8,
       "y": 4.2,
       "label": 1,
       "prediction": 0
      },
      {
       "id": 111,
       "x": 7.2,
       "y": 4.8,
       "label": 1,
       "prediction": 0
      },
      {
       "id": 112,
       "x": 8.7,
       "y": 5.3,
       "label": 1,
       "prediction": 0
      },
      {
       "id": 113,
       "x": 1.4,
       "y": 7.2,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 114,
       "x": 3.3,
       "y": 8.1,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 115,
       "x": 4.8,
       "y": 7.6,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 116,
       "x": 6.8,
       "y": 8.2,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 117,
       "x": 8.3,
       "y": 7.1,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 118,
       "x": 9.2,
       "y": 8.8,
       "label": 1,
       "prediction": 1
      }
     ]
    }
   },
   {
    "depth": 3,
    "leaves": 5,
    "training": {
     "n": 24,
     "correct": 23,
     "accuracy": 0.9583333333333334,
     "rows": [
      {
       "id": 1,
       "x": 1,
       "y": 2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 2,
       "x": 2,
       "y": 3,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 3,
       "x": 3,
       "y": 1,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 4,
       "x": 4,
       "y": 2.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 5,
       "x": 5,
       "y": 1.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 6,
       "x": 6,
       "y": 2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 7,
       "x": 7,
       "y": 1,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 8,
       "x": 8,
       "y": 2.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 9,
       "x": 9,
       "y": 1.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 10,
       "x": 1.5,
       "y": 5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 11,
       "x": 3.5,
       "y": 4.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 12,
       "x": 4.5,
       "y": 5.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 13,
       "x": 6,
       "y": 4.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 14,
       "x": 7,
       "y": 5.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 15,
       "x": 8,
       "y": 4,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 16,
       "x": 9,
       "y": 6,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 17,
       "x": 1,
       "y": 7.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 18,
       "x": 2.5,
       "y": 8.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 19,
       "x": 4,
       "y": 7,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 20,
       "x": 5,
       "y": 9,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 21,
       "x": 6.5,
       "y": 7.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 22,
       "x": 8,
       "y": 8.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 23,
       "x": 9,
       "y": 9,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 24,
       "x": 2.8,
       "y": 1.8,
       "label": 1,
       "prediction": 0
      }
     ]
    },
    "validation": {
     "n": 18,
     "correct": 18,
     "accuracy": 1,
     "rows": [
      {
       "id": 101,
       "x": 1.2,
       "y": 1.4,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 102,
       "x": 2.6,
       "y": 2.4,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 103,
       "x": 3.2,
       "y": 1.8,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 104,
       "x": 4.7,
       "y": 2.8,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 105,
       "x": 6.2,
       "y": 1.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 106,
       "x": 8.8,
       "y": 2.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 107,
       "x": 1.8,
       "y": 4.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 108,
       "x": 4.2,
       "y": 5.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 109,
       "x": 5.1,
       "y": 4.8,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 110,
       "x": 5.8,
       "y": 4.2,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 111,
       "x": 7.2,
       "y": 4.8,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 112,
       "x": 8.7,
       "y": 5.3,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 113,
       "x": 1.4,
       "y": 7.2,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 114,
       "x": 3.3,
       "y": 8.1,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 115,
       "x": 4.8,
       "y": 7.6,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 116,
       "x": 6.8,
       "y": 8.2,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 117,
       "x": 8.3,
       "y": 7.1,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 118,
       "x": 9.2,
       "y": 8.8,
       "label": 1,
       "prediction": 1
      }
     ]
    }
   },
   {
    "depth": 4,
    "leaves": 6,
    "training": {
     "n": 24,
     "correct": 24,
     "accuracy": 1,
     "rows": [
      {
       "id": 1,
       "x": 1,
       "y": 2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 2,
       "x": 2,
       "y": 3,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 3,
       "x": 3,
       "y": 1,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 4,
       "x": 4,
       "y": 2.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 5,
       "x": 5,
       "y": 1.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 6,
       "x": 6,
       "y": 2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 7,
       "x": 7,
       "y": 1,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 8,
       "x": 8,
       "y": 2.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 9,
       "x": 9,
       "y": 1.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 10,
       "x": 1.5,
       "y": 5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 11,
       "x": 3.5,
       "y": 4.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 12,
       "x": 4.5,
       "y": 5.5,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 13,
       "x": 6,
       "y": 4.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 14,
       "x": 7,
       "y": 5.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 15,
       "x": 8,
       "y": 4,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 16,
       "x": 9,
       "y": 6,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 17,
       "x": 1,
       "y": 7.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 18,
       "x": 2.5,
       "y": 8.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 19,
       "x": 4,
       "y": 7,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 20,
       "x": 5,
       "y": 9,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 21,
       "x": 6.5,
       "y": 7.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 22,
       "x": 8,
       "y": 8.5,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 23,
       "x": 9,
       "y": 9,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 24,
       "x": 2.8,
       "y": 1.8,
       "label": 1,
       "prediction": 1
      }
     ]
    },
    "validation": {
     "n": 18,
     "correct": 17,
     "accuracy": 0.9444444444444444,
     "rows": [
      {
       "id": 101,
       "x": 1.2,
       "y": 1.4,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 102,
       "x": 2.6,
       "y": 2.4,
       "label": 0,
       "prediction": 1
      },
      {
       "id": 103,
       "x": 3.2,
       "y": 1.8,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 104,
       "x": 4.7,
       "y": 2.8,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 105,
       "x": 6.2,
       "y": 1.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 106,
       "x": 8.8,
       "y": 2.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 107,
       "x": 1.8,
       "y": 4.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 108,
       "x": 4.2,
       "y": 5.2,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 109,
       "x": 5.1,
       "y": 4.8,
       "label": 0,
       "prediction": 0
      },
      {
       "id": 110,
       "x": 5.8,
       "y": 4.2,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 111,
       "x": 7.2,
       "y": 4.8,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 112,
       "x": 8.7,
       "y": 5.3,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 113,
       "x": 1.4,
       "y": 7.2,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 114,
       "x": 3.3,
       "y": 8.1,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 115,
       "x": 4.8,
       "y": 7.6,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 116,
       "x": 6.8,
       "y": 8.2,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 117,
       "x": 8.3,
       "y": 7.1,
       "label": 1,
       "prediction": 1
      },
      {
       "id": 118,
       "x": 9.2,
       "y": 8.8,
       "label": 1,
       "prediction": 1
      }
     ]
    }
   }
  ]
 },
 "reflection": {
  "question": "第1题 · 为什么按人数加权：24条训练记录含12苹果、12橙子。用“硬度≤5.75”切分后，左组16条中有12苹果、4橙子，右组8条全是橙子。请算切分前基尼值、左右基尼值、切分后加权基尼和基尼下降，并解释为什么不能把两组各算一半。",
  "application": "第2题 · 新水果怎样走：固定本课深度3的树，根先问“硬度≤5.75”，是则继续问“硬度≤3.5”，后一个问题回答否则问“甜度≤5.25”。最后这个问题的否分支叶子含0苹果、3橙子。甜度6、硬度4.5的水果会怎样逐步走，最终预测什么？这次走路径是在训练树还是使用已学规则？请说明。",
  "reason": "第3题 · 更深一定更好吗：同一24条训练、18条验证上，深度3训练正确23/24、验证18/18；深度4训练24/24、验证17/18。你会优先选哪个深度，依据是什么？训练全对为什么仍可能更差，验证全对又为什么不等于未来永远全对？正式验收还应准备什么数据？"
 },
 "number": 12,
 "title": "决策树：怎样提出一个好问题？"
}));
