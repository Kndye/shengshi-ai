'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.MLForestContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 准备同一份水果数据",
   "requires": [],
   "task": "运行，核对24条训练、18条验证。",
   "explain": "X每行是甜度、硬度；labels是对应的0/1类别。验证记录不参与fit。RandomForestClassifier是现成的随机森林工具，不需要自己写抽样器或递归长树函数。",
   "code": "import numpy as np\nfrom sklearn.ensemble import RandomForestClassifier\ntrain = np.array([[1,2,0],[2,3,0],[3,1,0],[4,2.5,0],[5,1.5,0],[6,2,0],[7,1,0],[8,2.5,0],[9,1.5,0],[1.5,5,0],[3.5,4.5,0],[4.5,5.5,0],[6,4.5,1],[7,5.5,1],[8,4,1],[9,6,1],[1,7.5,1],[2.5,8.5,1],[4,7,1],[5,9,1],[6.5,7.5,1],[8,8.5,1],[9,9,1],[2.8,1.8,1]])\nvalid = np.array([[1.2,1.4,0],[2.6,2.4,0],[3.2,1.8,0],[4.7,2.8,0],[6.2,1.2,0],[8.8,2.2,0],[1.8,4.2,0],[4.2,5.2,0],[5.1,4.8,0],[5.8,4.2,1],[7.2,4.8,1],[8.7,5.3,1],[1.4,7.2,1],[3.3,8.1,1],[4.8,7.6,1],[6.8,8.2,1],[8.3,7.1,1],[9.2,8.8,1]])\nX, labels = train[:, :2], train[:, 2].astype(int)\nX_valid, y_valid = valid[:, :2], valid[:, 2].astype(int)\nprint(\"训练 / 验证条数：\", len(X), len(X_valid))"
  },
  {
   "id": "train",
   "chapter": 4,
   "title": "② 用五棵树建立森林",
   "requires": [
    "data"
   ],
   "task": "运行，查看第一棵树抽到的编号和根问题。",
   "explain": "n_estimators是树数量；max_depth固定为4；max_features=1表示每个节点先随机选1个候选特征；bootstrap=True表示有放回抽样。random_state=73固定工具抽样，n_jobs=1按单个任务执行。树数量不是训练轮次。",
   "code": "forest = RandomForestClassifier(n_estimators=5, max_depth=4, max_features=1,\n                                bootstrap=True, random_state=73, n_jobs=1).fit(X, labels)\nprint(\"实际树数量：\", len(forest.estimators_))\nprint(\"第一棵抽到的编号：\", forest.estimators_samples_[0] + 1)\nroot = forest.estimators_[0].tree_\nprint(\"第一棵根问题：\", [\"甜度\", \"硬度\"][root.feature[0]], \"<=\", root.threshold[0])"
  },
  {
   "id": "vote",
   "chapter": 4,
   "title": "③ 分别算支持，再求平均",
   "requires": [
    "train"
   ],
   "task": "运行，核对五行支持比例和平均结果。把new_fruit改成[[8.,8.]]，只重跑本格。",
   "explain": "predict_proba给出每类支持比例。每一行是一棵树，列按苹果0、橙子1排列；mean(axis=0)按列求平均。最后用森林工具核对。新水果没有真实标签，不计算准确率；没有重新训练。",
   "code": "new_fruit = np.array([[2.5, 2.]])\nper_tree = np.array([tree.predict_proba(new_fruit)[0] for tree in forest.estimators_])\nprint(\"逐树支持（苹果、橙子）：\\n\", per_tree)\nprint(\"逐树平均：\", per_tree.mean(axis=0))\nprint(\"工具核对：\", forest.predict_proba(new_fruit)[0])\nprint(\"森林预测（0苹果、1橙子）：\", int(forest.predict(new_fruit)[0]))"
  },
  {
   "id": "compare",
   "chapter": 4,
   "title": "④ 固定数据，比较树数量",
   "requires": [
    "data"
   ],
   "task": "运行，比较1、5、20、50棵树。只改树数量，保留其余设置和同一份验证。",
   "explain": "每个方案都只用24条训练记录fit，再predict验证并数正确条数。相同随机编号使较大森林保留同一开头的树。候选模型用candidate命名，不覆盖②的forest；比较不改③预测。",
   "code": "for number in [1, 5, 20, 50]:\n    candidate = RandomForestClassifier(n_estimators=number, max_depth=4, max_features=1,\n                                       bootstrap=True, random_state=73, n_jobs=1).fit(X, labels)\n    a = int((candidate.predict(X) == labels).sum())\n    b = int((candidate.predict(X_valid) == y_valid).sum())\n    print(\"树数量 / 训练正确 / 验证正确：\", number, a, \"/\", len(labels), b, \"/\", len(y_valid))"
  }
 ],
 "chapters": [
  {
   "title": "为什么要让不同的树一起判断？",
   "short": "森林解决什么",
   "duration": "6分钟",
   "html": "<p class=\"ml-lead\">一棵树可能对个别训练记录很敏感。随机森林训练多棵有差别的树，再把它们的判断合起来，减轻某一棵树的偶然偏差。</p><p>沿用第12课24条训练、18条验证水果记录。甜度、硬度是输入，苹果0、橙子1是类别。每棵树仍按基尼下降选问题；变化在于它看到的训练记录和每个节点可考虑的特征。</p><details class=\"ml-deeper\" id=\"mlrf13TrainRecords\"><summary>查看完整24条训练记录</summary><p>用于抽样和寻找问题。与第12课相同，均为课堂模拟。甜度/硬度0～10，苹果0、橙子1。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>甜度</th><th>硬度</th><th>类别</th></tr></thead><tbody><tr><td>1</td><td>1</td><td>2</td><td>0 · 苹果</td></tr><tr><td>2</td><td>2</td><td>3</td><td>0 · 苹果</td></tr><tr><td>3</td><td>3</td><td>1</td><td>0 · 苹果</td></tr><tr><td>4</td><td>4</td><td>2.5</td><td>0 · 苹果</td></tr><tr><td>5</td><td>5</td><td>1.5</td><td>0 · 苹果</td></tr><tr><td>6</td><td>6</td><td>2</td><td>0 · 苹果</td></tr><tr><td>7</td><td>7</td><td>1</td><td>0 · 苹果</td></tr><tr><td>8</td><td>8</td><td>2.5</td><td>0 · 苹果</td></tr><tr><td>9</td><td>9</td><td>1.5</td><td>0 · 苹果</td></tr><tr><td>10</td><td>1.5</td><td>5</td><td>0 · 苹果</td></tr><tr><td>11</td><td>3.5</td><td>4.5</td><td>0 · 苹果</td></tr><tr><td>12</td><td>4.5</td><td>5.5</td><td>0 · 苹果</td></tr><tr><td>13</td><td>6</td><td>4.5</td><td>1 · 橙子</td></tr><tr><td>14</td><td>7</td><td>5.5</td><td>1 · 橙子</td></tr><tr><td>15</td><td>8</td><td>4</td><td>1 · 橙子</td></tr><tr><td>16</td><td>9</td><td>6</td><td>1 · 橙子</td></tr><tr><td>17</td><td>1</td><td>7.5</td><td>1 · 橙子</td></tr><tr><td>18</td><td>2.5</td><td>8.5</td><td>1 · 橙子</td></tr><tr><td>19</td><td>4</td><td>7</td><td>1 · 橙子</td></tr><tr><td>20</td><td>5</td><td>9</td><td>1 · 橙子</td></tr><tr><td>21</td><td>6.5</td><td>7.5</td><td>1 · 橙子</td></tr><tr><td>22</td><td>8</td><td>8.5</td><td>1 · 橙子</td></tr><tr><td>23</td><td>9</td><td>9</td><td>1 · 橙子</td></tr><tr><td>24</td><td>2.8</td><td>1.8</td><td>1 · 橙子</td></tr></tbody></table></div></details><details class=\"ml-deeper\" id=\"mlrf13ValidationRecords\"><summary>查看完整18条验证记录</summary><p>不参加抽样、找问题，只用于比较森林。与第12课相同，均为课堂模拟。甜度/硬度0～10，苹果0、橙子1。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>甜度</th><th>硬度</th><th>类别</th></tr></thead><tbody><tr><td>101</td><td>1.2</td><td>1.4</td><td>0 · 苹果</td></tr><tr><td>102</td><td>2.6</td><td>2.4</td><td>0 · 苹果</td></tr><tr><td>103</td><td>3.2</td><td>1.8</td><td>0 · 苹果</td></tr><tr><td>104</td><td>4.7</td><td>2.8</td><td>0 · 苹果</td></tr><tr><td>105</td><td>6.2</td><td>1.2</td><td>0 · 苹果</td></tr><tr><td>106</td><td>8.8</td><td>2.2</td><td>0 · 苹果</td></tr><tr><td>107</td><td>1.8</td><td>4.2</td><td>0 · 苹果</td></tr><tr><td>108</td><td>4.2</td><td>5.2</td><td>0 · 苹果</td></tr><tr><td>109</td><td>5.1</td><td>4.8</td><td>0 · 苹果</td></tr><tr><td>110</td><td>5.8</td><td>4.2</td><td>1 · 橙子</td></tr><tr><td>111</td><td>7.2</td><td>4.8</td><td>1 · 橙子</td></tr><tr><td>112</td><td>8.7</td><td>5.3</td><td>1 · 橙子</td></tr><tr><td>113</td><td>1.4</td><td>7.2</td><td>1 · 橙子</td></tr><tr><td>114</td><td>3.3</td><td>8.1</td><td>1 · 橙子</td></tr><tr><td>115</td><td>4.8</td><td>7.6</td><td>1 · 橙子</td></tr><tr><td>116</td><td>6.8</td><td>8.2</td><td>1 · 橙子</td></tr><tr><td>117</td><td>8.3</td><td>7.1</td><td>1 · 橙子</td></tr><tr><td>118</td><td>9.2</td><td>8.8</td><td>1 · 橙子</td></tr></tbody></table></div></details><p>如果把同一棵树复制5份，每份对同一水果给出的结果一样，合起来不会多出新意见。森林需要<b>树之间有差别</b>，还要让每棵树有一定判断能力；随机不等于随便给答案。</p><div class=\"ml-note\">“树数量”表示建立多少棵不同的决策树，不是梯度下降的训练轮次。本课固定每棵树最大深度4，不同时堆很多参数。</div>"
  },
  {
   "title": "两种随机，各自怎样产生差别？",
   "short": "抽样与随机特征",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">第一种随机改变每棵树拿到的记录，第二种随机改变每个节点先考虑哪些特征。门槛仍按基尼认真比较。</p><h3>1. 有放回抽样：抽24次，不保证24条全出现</h3><p>从24条训练记录中随机抽1条，放回，再独立抽下一条，累计24次。每次各编号机会相同；同一条可以重复，被重复抽中的记录在该树里也重复计数。</p><p>默认第1棵树开头抽到的编号是3、5、10、11、3、21、19、5。24次实际只包含14个不同编号；有些编号重复，有些没抽到，不是新增加24条实测数据。</p><p>以某个固定编号为例：一次抽中概率1/24，一次没抽中23/24。24次独立抽样都没抽中，要连乘24次：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}P(\\text{一次未抽中})&amp;=1-\\frac1{24}=\\frac{23}{24}\\\\P(\\text{24次均未抽中})&amp;=(\\frac{23}{24})^{24}\\\\&amp;\\approx0.3601=36.0\\%\\\\P(\\text{至少出现一次})&amp;=1-(\\frac{23}{24})^{24}\\\\&amp;\\approx0.6399=64.0\\%\\end{aligned}\">\\begin{aligned}P(\\text{一次未抽中})&amp;=1-\\frac1{24}=\\frac{23}{24}\\\\P(\\text{24次均未抽中})&amp;=(\\frac{23}{24})^{24}\\\\&amp;\\approx0.3601=36.0\\%\\\\P(\\text{至少出现一次})&amp;=1-(\\frac{23}{24})^{24}\\\\&amp;\\approx0.6399=64.0\\%\\end{aligned}</div><p>所以该编号至少出现一次的概率约64.0%。这不是每棵树一定抽到64%的不同记录，而是重复抽样时的平均规律。</p><details class=\"ml-deeper\"><summary>为什么平均大约有15.36个不同编号？</summary><p>令Iᵢ在第i条至少出现一次时为1，否则为0。不同编号个数D=I₁+…+I₂₄。期望E可理解为大量重复抽样的平均；每个Iᵢ的期望等于它取1的概率，因此：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}E(D)&amp;=\\sum_{i=1}^{24}E(I_i)\\\\&amp;=24[1-(\\frac{23}{24})^{24}]\\\\&amp;\\approx15.36\\end{aligned}\">\\begin{aligned}E(D)&amp;=\\sum_{i=1}^{24}E(I_i)\\\\&amp;=24[1-(\\frac{23}{24})^{24}]\\\\&amp;\\approx15.36\\end{aligned}</div><p>单次不同编号数仍是整数，默认第1棵为14。这个求和用期望的可加性，不要求24个Iᵢ彼此独立。未抽到的记录常称袋外记录；本课仍统一用另留18条验证。</p></details><h3>2. 每到一个节点，重新抽候选特征</h3><p>本课有甜度、硬度两个特征，设置每次先随机选1个。例如节点拿到“硬度”，就在本节点记录的不同硬度值之间比较门槛，按第12课的加权基尼下降选最好问题。</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}G_{\\rm 后}&amp;=\\frac{N_L}{N}G_L+\\frac{N_R}{N}G_R\\\\\\Delta G&amp;=G_{\\rm 前}-G_{\\rm 后}\\end{aligned}\">\\begin{aligned}G_{\\rm 后}&amp;=\\frac{N_L}{N}G_L+\\frac{N_R}{N}G_R\\\\\\Delta G&amp;=G_{\\rm 前}-G_{\\rm 后}\\end{aligned}</div><p>这里N是当前节点记录数，Nᴸ、Nᴿ分别是左、右分支记录数，Gᴸ、Gᴿ是两边的基尼；先按记录占比求划分后的混杂程度，再用划分前减去它。下一个节点会重新选候选特征，不是整棵树永远只看一列。若抽到的特征没有有效切分，工具可能继续检查其他特征。不同树也可能碰巧问同一个根问题，随机不保证每个节点都不同。</p>"
  },
  {
   "title": "从每片叶子，推到森林的共同判断",
   "short": "支持比例与平均",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">本课使用的工具让每棵树先给出各类别的支持比例，再对所有树等权平均。把它简单说成“投票”很直观，但混杂叶子时要算清比例。</p><p>固定新水果甜度2.5、硬度2，没有真实标签。默认5棵树走到的叶子如下。次数包含有放回抽样的重复记录：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>树</th><th>叶子 苹果/橙子次数</th><th>苹果支持</th><th>橙子支持</th></tr></thead><tbody><tr><td>1</td><td>12 / 0</td><td>100.0%</td><td>0.0%</td></tr><tr><td>2</td><td>3 / 2</td><td>60.0%</td><td>40.0%</td></tr><tr><td>3</td><td>0 / 1</td><td>0.0%</td><td>100.0%</td></tr><tr><td>4</td><td>0 / 4</td><td>0.0%</td><td>100.0%</td></tr><tr><td>5</td><td>0 / 3</td><td>0.0%</td><td>100.0%</td></tr></tbody></table></div><h3>1. 一棵树：先把叶子次数变比例</h3><p>第2棵叶子3苹果、2橙子，共5次；橙子支持为2/5=0.4。一般用t表示第几棵树，c表示类别，nₜ,꜀是该叶子类别c的抽中次数：</p><div class=\"ml-math\" data-tex=\"p_{t,c}=\\frac{n_{t,c}}{n_{t,0}+n_{t,1}}\">p_{t,c}=\\frac{n_{t,c}}{n_{t,0}+n_{t,1}}</div><h3>2. 五棵树：每棵权重相同，先平均再选类别</h3><p>T是树数量，Σ表示把每棵支持相加。不能直接把不同大小叶子的次数合并，否则大叶子会获得更大权重：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}s_c&amp;=\\frac1T\\sum_{t=1}^{T}p_{t,c}\\\\s_{\\rm 橙}&amp;=\\frac{0+0.4+1+1+1}{5}\\\\&amp;=\\frac{3.4}{5}=0.68\\\\s_{\\rm 苹}&amp;=\\frac{1+0.6+0+0+0}{5}=0.32\\end{aligned}\">\\begin{aligned}s_c&amp;=\\frac1T\\sum_{t=1}^{T}p_{t,c}\\\\s_{\\rm 橙}&amp;=\\frac{0+0.4+1+1+1}{5}\\\\&amp;=\\frac{3.4}{5}=0.68\\\\s_{\\rm 苹}&amp;=\\frac{1+0.6+0+0+0}{5}=0.32\\end{aligned}</div><p>平均橙子支持68%高于苹果32%，因此预测橙子。它不是“判断正确率68%”，也不能直接当成现实中“有68%的把握正确”；没有真实标签，不能判断这个新水果对错。</p><details class=\"ml-deeper\"><summary>为什么不总等于“3票对2票”？</summary><p>本例硬类别票数是橙子3票、苹果2票，但橙子支持68%，不是3/5=60%。若叶子都是纯的，支持只有0或1，平均才等于多数票比例。</p><p>两者甚至可能给不同类别：三棵树橙子支持为51%、51%、0%，按硬票是橙子2票、苹果1票；平均橙子仅(0.51+0.51+0)/3=34%，工具会选苹果。不要把平均支持、硬票和合并叶子次数混用。</p></details><div id=\"mlrf13ForestVisual\" data-mlrf13-visual-slot=\"forest\"></div>"
  },
  {
   "title": "树多一些，为什么常更稳，却未必更准？",
   "short": "稳定性与验证",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">多棵树的偏差若不总朝同一方向，平均后可以互相缓和；如果它们总犯同样的错，多加几棵帮助就很小。</p><details class=\"ml-deeper\"><summary>用方差公式说明“不同意见”的作用</summary><p>固定一个新输入，重复抽样训练，令Zₜ为第t棵给出的某类支持。为便于推导，假设每棵支持的方差都是σ²，不同树两两相关系数都为ρ；这里只是简化分析。</p><p>平均支持S=(Z₁+…+Zₜ)/T。和的方差等于每项方差相加，再加每一对的两倍协方差。不同树共T(T−1)/2对，且Cov(Zᵢ,Zⱼ)=ρσ²：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\operatorname{Var}(S)&amp;=\\frac1{T^2}\\left[T\\sigma^2+2\\frac{T(T-1)}2\\rho\\sigma^2\\right]\\\\&amp;=\\frac{\\sigma^2}{T}+\\frac{T-1}{T}\\rho\\sigma^2\\\\&amp;=\\rho\\sigma^2+\\frac{1-\\rho}{T}\\sigma^2\\end{aligned}\">\\begin{aligned}\\operatorname{Var}(S)&amp;=\\frac1{T^2}\\left[T\\sigma^2+2\\frac{T(T-1)}2\\rho\\sigma^2\\right]\\\\&amp;=\\frac{\\sigma^2}{T}+\\frac{T-1}{T}\\rho\\sigma^2\\\\&amp;=\\rho\\sigma^2+\\frac{1-\\rho}{T}\\sigma^2\\end{aligned}</div><p>若ρ=1，树总一起变化，平均方差仍是σ²；若ρ=0，才随树数缩为σ²/T。两种随机有助于降低树间同步程度，但这个式子不证明验证准确率一定升高；稳定也可能稳定地犯错。</p></details><p>因此要看同一份验证。默认本地工具固定随机编号73、最大深度4、每节点候选1个，只有树数量变化，参考结果如下。由本站Python实际运行生成，不随代码编辑改变：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>树数量</th><th>训练正确</th><th>验证正确</th></tr></thead><tbody><tr><td>1</td><td>19/24</td><td>15/18</td></tr><tr><td>5</td><td>22/24</td><td>15/18</td></tr><tr><td>20</td><td>23/24</td><td>17/18</td></tr><tr><td>50</td><td>24/24</td><td>18/18</td></tr></tbody></table></div><p>例如20棵验证17/18≈94.4%；50棵这次是18/18。此结果只支持本例，不代表树越多总会提高，也不保证以后都是100%。更多树还增加计算时间与内存。</p><p>验证用于选择树数量；选好后正式验收还需独立测试，本课没有独立测试。默认参考和动画使用随站点提供的scikit-learn 1.6.1模型；换随机编号、参数或工具版本，结果可能不同。</p>"
  },
  {
   "title": "四格短Python，建立并核对一片森林",
   "short": "用代码核对",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">准备数据 → 用工具建5棵树 → 逐树支持与平均 → 比较树数量。代码已写好，直接按顺序运行。</p><p>fit用训练记录建立森林，predict_proba给出支持比例，predict给出类别。重点看输入、输出和平均过程。正文与动画是默认参考，实际输出来自下面当前代码，修改代码不会改参考。</p><div id=\"mlrf13PythonControls\"></div><div data-mlrf13-code-slot=\"data\"></div><div data-mlrf13-code-slot=\"train\"></div><div data-mlrf13-code-slot=\"vote\"></div><div data-mlrf13-code-slot=\"compare\"></div><div id=\"mlrf13Reflection\"></div><section class=\"ml-finish\"><h3>学完带走讲义与记录</h3><p>填写并点击“保存这份说明”后，再下载学习记录TXT交给老师。TXT包含题目、学生信息和已保存回答；Notebook保留完整讲义、代码与实际输出。</p><p>客户端无需安装Python，本地提供全部运行资源。Notebook含完整讲义、公式推导、数据表、当前动画步骤、代码与真实输出。菜单往返留草稿，刷新重来；需要留存请下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-mlrf13-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-mlrf13-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reference": {
  "model": {
   "number": 5,
   "seed": 73,
   "maxDepth": 4,
   "sklearn": "1.6.1",
   "trees": [
    {
     "index": 0,
     "draw": [
      2,
      4,
      9,
      10,
      2,
      20,
      18,
      4,
      19,
      10,
      6,
      14,
      10,
      0,
      21,
      19,
      2,
      21,
      19,
      13,
      16,
      0,
      17,
      14
     ],
     "frequency": [
      2,
      0,
      3,
      0,
      2,
      0,
      1,
      0,
      0,
      1,
      3,
      0,
      0,
      1,
      2,
      0,
      1,
      1,
      1,
      3,
      1,
      2,
      0,
      0
     ],
     "root": {
      "id": 1,
      "depth": 0,
      "n": 24,
      "counts": [
       12,
       12
      ],
      "ids": [
       3,
       5,
       10,
       11,
       3,
       21,
       19,
       5,
       20,
       11,
       7,
       15,
       11,
       1,
       22,
       20,
       3,
       22,
       20,
       14,
       17,
       1,
       18,
       15
      ],
      "leaf": false,
      "prediction": 0,
      "gini": 0.5,
      "feature": "y",
      "threshold": 5.25,
      "left": {
       "id": 2,
       "depth": 1,
       "n": 14,
       "counts": [
        12,
        2
       ],
       "ids": [
        3,
        5,
        10,
        11,
        3,
        5,
        11,
        7,
        15,
        11,
        1,
        3,
        1,
        15
       ],
       "leaf": false,
       "prediction": 0,
       "gini": 0.24489795918367352,
       "feature": "x",
       "threshold": 7.5,
       "left": {
        "id": 3,
        "depth": 2,
        "n": 12,
        "counts": [
         12,
         0
        ],
        "ids": [
         3,
         5,
         10,
         11,
         3,
         5,
         11,
         7,
         11,
         1,
         3,
         1
        ],
        "leaf": true,
        "prediction": 0,
        "gini": 0
       },
       "right": {
        "id": 4,
        "depth": 2,
        "n": 2,
        "counts": [
         0,
         2
        ],
        "ids": [
         15,
         15
        ],
        "leaf": true,
        "prediction": 1,
        "gini": 0
       }
      },
      "right": {
       "id": 5,
       "depth": 1,
       "n": 10,
       "counts": [
        0,
        10
       ],
       "ids": [
        21,
        19,
        20,
        22,
        20,
        22,
        20,
        14,
        17,
        18
       ],
       "leaf": true,
       "prediction": 1,
       "gini": 0
      }
     },
     "nodes": 5,
     "leaves": 3,
     "depth": 2
    },
    {
     "index": 1,
     "draw": [
      20,
      22,
      10,
      9,
      8,
      8,
      19,
      23,
      5,
      20,
      21,
      17,
      15,
      17,
      12,
      17,
      1,
      4,
      13,
      9,
      4,
      1,
      12,
      10
     ],
     "frequency": [
      0,
      2,
      0,
      0,
      2,
      1,
      0,
      0,
      2,
      2,
      2,
      0,
      2,
      1,
      0,
      1,
      0,
      3,
      0,
      1,
      2,
      1,
      1,
      1
     ],
     "root": {
      "id": 1,
      "depth": 0,
      "n": 24,
      "counts": [
       11,
       13
      ],
      "ids": [
       21,
       23,
       11,
       10,
       9,
       9,
       20,
       24,
       6,
       21,
       22,
       18,
       16,
       18,
       13,
       18,
       2,
       5,
       14,
       10,
       5,
       2,
       13,
       11
      ],
      "leaf": false,
      "prediction": 1,
      "gini": 0.4965277777777778,
      "feature": "y",
      "threshold": 5.25,
      "left": {
       "id": 2,
       "depth": 1,
       "n": 14,
       "counts": [
        11,
        3
       ],
       "ids": [
        11,
        10,
        9,
        9,
        24,
        6,
        13,
        2,
        5,
        10,
        5,
        2,
        13,
        11
       ],
       "leaf": false,
       "prediction": 0,
       "gini": 0.33673469387755106,
       "feature": "y",
       "threshold": 1.649999976158142,
       "left": {
        "id": 3,
        "depth": 2,
        "n": 4,
        "counts": [
         4,
         0
        ],
        "ids": [
         9,
         9,
         5,
         5
        ],
        "leaf": true,
        "prediction": 0,
        "gini": 0
       },
       "right": {
        "id": 4,
        "depth": 2,
        "n": 10,
        "counts": [
         7,
         3
        ],
        "ids": [
         11,
         10,
         24,
         6,
         13,
         2,
         10,
         2,
         13,
         11
        ],
        "leaf": false,
        "prediction": 0,
        "gini": 0.42000000000000004,
        "feature": "x",
        "threshold": 2.399999976158142,
        "left": {
         "id": 5,
         "depth": 3,
         "n": 4,
         "counts": [
          4,
          0
         ],
         "ids": [
          10,
          2,
          10,
          2
         ],
         "leaf": true,
         "prediction": 0,
         "gini": 0
        },
        "right": {
         "id": 6,
         "depth": 3,
         "n": 6,
         "counts": [
          3,
          3
         ],
         "ids": [
          11,
          24,
          6,
          13,
          13,
          11
         ],
         "leaf": false,
         "prediction": 0,
         "gini": 0.5,
         "feature": "y",
         "threshold": 1.899999976158142,
         "left": {
          "id": 7,
          "depth": 4,
          "n": 1,
          "counts": [
           0,
           1
          ],
          "ids": [
           24
          ],
          "leaf": true,
          "prediction": 1,
          "gini": 0
         },
         "right": {
          "id": 8,
          "depth": 4,
          "n": 5,
          "counts": [
           3,
           2
          ],
          "ids": [
           11,
           6,
           13,
           13,
           11
          ],
          "leaf": true,
          "prediction": 0,
          "gini": 0.48
         }
        }
       }
      },
      "right": {
       "id": 9,
       "depth": 1,
       "n": 10,
       "counts": [
        0,
        10
       ],
       "ids": [
        21,
        23,
        20,
        21,
        22,
        18,
        16,
        18,
        18,
        14
       ],
       "leaf": true,
       "prediction": 1,
       "gini": 0
      }
     },
     "nodes": 9,
     "leaves": 5,
     "depth": 4
    },
    {
     "index": 2,
     "draw": [
      3,
      13,
      1,
      8,
      22,
      21,
      15,
      9,
      6,
      18,
      23,
      18,
      1,
      8,
      16,
      14,
      2,
      3,
      7,
      19,
      20,
      20,
      8,
      12
     ],
     "frequency": [
      0,
      2,
      1,
      2,
      0,
      0,
      1,
      1,
      3,
      1,
      0,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      2,
      1,
      2,
      1,
      1,
      1
     ],
     "root": {
      "id": 1,
      "depth": 0,
      "n": 24,
      "counts": [
       11,
       13
      ],
      "ids": [
       4,
       14,
       2,
       9,
       23,
       22,
       16,
       10,
       7,
       19,
       24,
       19,
       2,
       9,
       17,
       15,
       3,
       4,
       8,
       20,
       21,
       21,
       9,
       13
      ],
      "leaf": false,
      "prediction": 1,
      "gini": 0.4965277777777778,
      "feature": "y",
      "threshold": 3.5,
      "left": {
       "id": 2,
       "depth": 1,
       "n": 11,
       "counts": [
        10,
        1
       ],
       "ids": [
        4,
        2,
        9,
        7,
        24,
        2,
        9,
        3,
        4,
        8,
        9
       ],
       "leaf": false,
       "prediction": 0,
       "gini": 0.1652892561983471,
       "feature": "x",
       "threshold": 2.899999976158142,
       "left": {
        "id": 3,
        "depth": 2,
        "n": 3,
        "counts": [
         2,
         1
        ],
        "ids": [
         2,
         24,
         2
        ],
        "leaf": false,
        "prediction": 0,
        "gini": 0.4444444444444444,
        "feature": "x",
        "threshold": 2.399999976158142,
        "left": {
         "id": 4,
         "depth": 3,
         "n": 2,
         "counts": [
          2,
          0
         ],
         "ids": [
          2,
          2
         ],
         "leaf": true,
         "prediction": 0,
         "gini": 0
        },
        "right": {
         "id": 5,
         "depth": 3,
         "n": 1,
         "counts": [
          0,
          1
         ],
         "ids": [
          24
         ],
         "leaf": true,
         "prediction": 1,
         "gini": 0
        }
       },
       "right": {
        "id": 6,
        "depth": 2,
        "n": 8,
        "counts": [
         8,
         0
        ],
        "ids": [
         4,
         9,
         7,
         9,
         3,
         4,
         8,
         9
        ],
        "leaf": true,
        "prediction": 0,
        "gini": 0
       }
      },
      "right": {
       "id": 7,
       "depth": 1,
       "n": 13,
       "counts": [
        1,
        12
       ],
       "ids": [
        14,
        23,
        22,
        16,
        10,
        19,
        19,
        17,
        15,
        20,
        21,
        21,
        13
       ],
       "leaf": false,
       "prediction": 1,
       "gini": 0.14201183431952658,
       "feature": "y",
       "threshold": 5.25,
       "left": {
        "id": 8,
        "depth": 2,
        "n": 3,
        "counts": [
         1,
         2
        ],
        "ids": [
         10,
         15,
         13
        ],
        "leaf": false,
        "prediction": 1,
        "gini": 0.4444444444444444,
        "feature": "y",
        "threshold": 4.75,
        "left": {
         "id": 9,
         "depth": 3,
         "n": 2,
         "counts": [
          0,
          2
         ],
         "ids": [
          15,
          13
         ],
         "leaf": true,
         "prediction": 1,
         "gini": 0
        },
        "right": {
         "id": 10,
         "depth": 3,
         "n": 1,
         "counts": [
          1,
          0
         ],
         "ids": [
          10
         ],
         "leaf": true,
         "prediction": 0,
         "gini": 0
        }
       },
       "right": {
        "id": 11,
        "depth": 2,
        "n": 10,
        "counts": [
         0,
         10
        ],
        "ids": [
         14,
         23,
         22,
         16,
         19,
         19,
         17,
         20,
         21,
         21
        ],
        "leaf": true,
        "prediction": 1,
        "gini": 0
       }
      }
     },
     "nodes": 11,
     "leaves": 6,
     "depth": 3
    },
    {
     "index": 3,
     "draw": [
      8,
      7,
      18,
      4,
      22,
      10,
      21,
      12,
      23,
      5,
      5,
      19,
      7,
      21,
      22,
      1,
      23,
      17,
      11,
      5,
      9,
      17,
      8,
      2
     ],
     "frequency": [
      0,
      1,
      1,
      0,
      1,
      3,
      0,
      2,
      2,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      2,
      1,
      1,
      0,
      2,
      2,
      2
     ],
     "root": {
      "id": 1,
      "depth": 0,
      "n": 24,
      "counts": [
       13,
       11
      ],
      "ids": [
       9,
       8,
       19,
       5,
       23,
       11,
       22,
       13,
       24,
       6,
       6,
       20,
       8,
       22,
       23,
       2,
       24,
       18,
       12,
       6,
       10,
       18,
       9,
       3
      ],
      "leaf": false,
      "prediction": 0,
      "gini": 0.4965277777777778,
      "feature": "x",
      "threshold": 2.25,
      "left": {
       "id": 2,
       "depth": 1,
       "n": 2,
       "counts": [
        2,
        0
       ],
       "ids": [
        2,
        10
       ],
       "leaf": true,
       "prediction": 0,
       "gini": 0
      },
      "right": {
       "id": 3,
       "depth": 1,
       "n": 22,
       "counts": [
        11,
        11
       ],
       "ids": [
        9,
        8,
        19,
        5,
        23,
        11,
        22,
        13,
        24,
        6,
        6,
        20,
        8,
        22,
        23,
        24,
        18,
        12,
        6,
        18,
        9,
        3
       ],
       "leaf": false,
       "prediction": 0,
       "gini": 0.5,
       "feature": "x",
       "threshold": 2.899999976158142,
       "left": {
        "id": 4,
        "depth": 2,
        "n": 4,
        "counts": [
         0,
         4
        ],
        "ids": [
         24,
         24,
         18,
         18
        ],
        "leaf": true,
        "prediction": 1,
        "gini": 0
       },
       "right": {
        "id": 5,
        "depth": 2,
        "n": 18,
        "counts": [
         11,
         7
        ],
        "ids": [
         9,
         8,
         19,
         5,
         23,
         11,
         22,
         13,
         6,
         6,
         20,
         8,
         22,
         23,
         12,
         6,
         9,
         3
        ],
        "leaf": false,
        "prediction": 0,
        "gini": 0.47530864197530864,
        "feature": "y",
        "threshold": 6.25,
        "left": {
         "id": 6,
         "depth": 3,
         "n": 12,
         "counts": [
          11,
          1
         ],
         "ids": [
          9,
          8,
          5,
          11,
          13,
          6,
          6,
          8,
          12,
          6,
          9,
          3
         ],
         "leaf": false,
         "prediction": 0,
         "gini": 0.1527777777777778,
         "feature": "x",
         "threshold": 5.5,
         "left": {
          "id": 7,
          "depth": 4,
          "n": 4,
          "counts": [
           4,
           0
          ],
          "ids": [
           5,
           11,
           12,
           3
          ],
          "leaf": true,
          "prediction": 0,
          "gini": 0
         },
         "right": {
          "id": 8,
          "depth": 4,
          "n": 8,
          "counts": [
           7,
           1
          ],
          "ids": [
           9,
           8,
           13,
           6,
           6,
           8,
           6,
           9
          ],
          "leaf": true,
          "prediction": 0,
          "gini": 0.21875
         }
        },
        "right": {
         "id": 9,
         "depth": 3,
         "n": 6,
         "counts": [
          0,
          6
         ],
         "ids": [
          19,
          23,
          22,
          20,
          22,
          23
         ],
         "leaf": true,
         "prediction": 1,
         "gini": 0
        }
       }
      }
     },
     "nodes": 9,
     "leaves": 5,
     "depth": 4
    },
    {
     "index": 4,
     "draw": [
      22,
      9,
      16,
      23,
      5,
      19,
      7,
      14,
      18,
      3,
      11,
      9,
      19,
      13,
      23,
      2,
      0,
      7,
      21,
      18,
      23,
      4,
      18,
      6
     ],
     "frequency": [
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      2,
      0,
      2,
      0,
      1,
      0,
      1,
      1,
      0,
      1,
      0,
      3,
      2,
      0,
      1,
      1,
      3
     ],
     "root": {
      "id": 1,
      "depth": 0,
      "n": 24,
      "counts": [
       11,
       13
      ],
      "ids": [
       23,
       10,
       17,
       24,
       6,
       20,
       8,
       15,
       19,
       4,
       12,
       10,
       20,
       14,
       24,
       3,
       1,
       8,
       22,
       19,
       24,
       5,
       19,
       7
      ],
      "leaf": false,
      "prediction": 1,
      "gini": 0.4965277777777778,
      "feature": "y",
      "threshold": 6.25,
      "left": {
       "id": 2,
       "depth": 1,
       "n": 16,
       "counts": [
        11,
        5
       ],
       "ids": [
        10,
        24,
        6,
        8,
        15,
        4,
        12,
        10,
        14,
        24,
        3,
        1,
        8,
        24,
        5,
        7
       ],
       "leaf": false,
       "prediction": 0,
       "gini": 0.4296875,
       "feature": "x",
       "threshold": 2.149999976158142,
       "left": {
        "id": 3,
        "depth": 2,
        "n": 3,
        "counts": [
         3,
         0
        ],
        "ids": [
         10,
         10,
         1
        ],
        "leaf": true,
        "prediction": 0,
        "gini": 0
       },
       "right": {
        "id": 4,
        "depth": 2,
        "n": 13,
        "counts": [
         8,
         5
        ],
        "ids": [
         24,
         6,
         8,
         15,
         4,
         12,
         14,
         24,
         3,
         8,
         24,
         5,
         7
        ],
        "leaf": false,
        "prediction": 0,
        "gini": 0.47337278106508873,
        "feature": "y",
        "threshold": 1.649999976158142,
        "left": {
         "id": 5,
         "depth": 3,
         "n": 3,
         "counts": [
          3,
          0
         ],
         "ids": [
          3,
          5,
          7
         ],
         "leaf": true,
         "prediction": 0,
         "gini": 0
        },
        "right": {
         "id": 6,
         "depth": 3,
         "n": 10,
         "counts": [
          5,
          5
         ],
         "ids": [
          24,
          6,
          8,
          15,
          4,
          12,
          14,
          24,
          8,
          24
         ],
         "leaf": false,
         "prediction": 0,
         "gini": 0.5,
         "feature": "x",
         "threshold": 3.399999976158142,
         "left": {
          "id": 7,
          "depth": 4,
          "n": 3,
          "counts": [
           0,
           3
          ],
          "ids": [
           24,
           24,
           24
          ],
          "leaf": true,
          "prediction": 1,
          "gini": 0
         },
         "right": {
          "id": 8,
          "depth": 4,
          "n": 7,
          "counts": [
           5,
           2
          ],
          "ids": [
           6,
           8,
           15,
           4,
           12,
           14,
           8
          ],
          "leaf": true,
          "prediction": 0,
          "gini": 0.40816326530612246
         }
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
       "ids": [
        23,
        17,
        20,
        19,
        20,
        22,
        19,
        19
       ],
       "leaf": true,
       "prediction": 1,
       "gini": 0
      }
     },
     "nodes": 9,
     "leaves": 5,
     "depth": 4
    }
   ]
  },
  "query": {
   "x": 2.5,
   "y": 2
  },
  "support": {
   "label": 1,
   "probability": [
    0.32,
    0.6799999999999999
   ],
   "votes": [
    2,
    3
   ],
   "results": [
    {
     "label": 0,
     "path": [
      {
       "node": 1,
       "feature": "y",
       "threshold": 5.25,
       "value": 2,
       "yes": true
      },
      {
       "node": 2,
       "feature": "x",
       "threshold": 7.5,
       "value": 2.5,
       "yes": true
      }
     ],
     "leaf": 3,
     "counts": [
      12,
      0
     ],
     "probability": [
      1,
      0
     ]
    },
    {
     "label": 0,
     "path": [
      {
       "node": 1,
       "feature": "y",
       "threshold": 5.25,
       "value": 2,
       "yes": true
      },
      {
       "node": 2,
       "feature": "y",
       "threshold": 1.649999976158142,
       "value": 2,
       "yes": false
      },
      {
       "node": 4,
       "feature": "x",
       "threshold": 2.399999976158142,
       "value": 2.5,
       "yes": false
      },
      {
       "node": 6,
       "feature": "y",
       "threshold": 1.899999976158142,
       "value": 2,
       "yes": false
      }
     ],
     "leaf": 8,
     "counts": [
      3,
      2
     ],
     "probability": [
      0.6,
      0.4
     ]
    },
    {
     "label": 1,
     "path": [
      {
       "node": 1,
       "feature": "y",
       "threshold": 3.5,
       "value": 2,
       "yes": true
      },
      {
       "node": 2,
       "feature": "x",
       "threshold": 2.899999976158142,
       "value": 2.5,
       "yes": true
      },
      {
       "node": 3,
       "feature": "x",
       "threshold": 2.399999976158142,
       "value": 2.5,
       "yes": false
      }
     ],
     "leaf": 5,
     "counts": [
      0,
      1
     ],
     "probability": [
      0,
      1
     ]
    },
    {
     "label": 1,
     "path": [
      {
       "node": 1,
       "feature": "x",
       "threshold": 2.25,
       "value": 2.5,
       "yes": false
      },
      {
       "node": 3,
       "feature": "x",
       "threshold": 2.899999976158142,
       "value": 2.5,
       "yes": true
      }
     ],
     "leaf": 4,
     "counts": [
      0,
      4
     ],
     "probability": [
      0,
      1
     ]
    },
    {
     "label": 1,
     "path": [
      {
       "node": 1,
       "feature": "y",
       "threshold": 6.25,
       "value": 2,
       "yes": true
      },
      {
       "node": 2,
       "feature": "x",
       "threshold": 2.149999976158142,
       "value": 2.5,
       "yes": false
      },
      {
       "node": 4,
       "feature": "y",
       "threshold": 1.649999976158142,
       "value": 2,
       "yes": false
      },
      {
       "node": 6,
       "feature": "x",
       "threshold": 3.399999976158142,
       "value": 2.5,
       "yes": true
      }
     ],
     "leaf": 7,
     "counts": [
      0,
      3
     ],
     "probability": [
      0,
      1
     ]
    }
   ]
  },
  "comparison": [
   {
    "number": 1,
    "training": {
     "n": 24,
     "correct": 19,
     "accuracy": 0.7916666666666666,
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
       "prediction": 1
      },
      {
       "id": 9,
       "x": 9,
       "y": 1.5,
       "label": 0,
       "prediction": 1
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
       "prediction": 1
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
       "prediction": 1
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
    "number": 5,
    "training": {
     "n": 24,
     "correct": 22,
     "accuracy": 0.9166666666666666,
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
       "prediction": 1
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
    "number": 20,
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
       "prediction": 0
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
   },
   {
    "number": 50,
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
   }
  ],
  "sklearn": "1.6.1"
 },
 "reflection": {
  "question": "第1题 · 随机在哪里：本课每棵树从24条训练记录中有放回抽24次，每个节点再随机选择候选特征。请解释为什么抽24次不一定见到24个不同编号，并写出某个编号24次都没被抽中的概率表达式。两种随机各自改变什么？把同一棵树复制5份，能否代替这样得到的森林？",
  "application": "第2题 · 多棵树怎样汇总：同一新水果在5棵树叶子的苹果/橙子次数依次为12/0、3/2、0/1、0/4、0/3，次数包含重复抽样。请先求各树的橙子支持比例，再按本课工具规则求森林的平均支持和预测类别。为什么不能直接合并所有叶子次数？算出的支持比例能否直接叫分类准确率？",
  "reason": "第3题 · 树多就一定更准吗：固定训练数据、每棵最大深度、候选特征规则和随机编号，只比较树数量；同一18条验证上，20棵判对17条、50棵判对18条。这能证明树越多永远越准吗？请解释树之间总犯同样错误时会怎样、更多树还有什么成本，以及选定数量后怎样独立验收。"
 },
 "number": 13,
 "title": "随机森林：让多棵树共同判断"
}));
