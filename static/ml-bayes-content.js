'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.MLBayesContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 准备同一份0/1数据",
   "requires": [],
   "task": "运行，核对20条训练和12条验证，第一行是[1,1,0]。",
   "explain": "每个三位字符串是一条消息的编码，顺序与上方完整数据表一致。split按空格拆开，内层int把每个字符变数字。X每行对应y同位置标签；np.repeat([1,0],[8,12])表示8条广告后接12条通知。验证标签是6条广告、6条通知。",
   "code": "import numpy as np\nfrom sklearn.naive_bayes import BernoulliNB\nwords = [\"免费\", \"优惠\", \"会议\"]\npatterns = \"110 110 110 110 100 100 010 000 100 100 100 001 001 001 001 001 000 000 000 000\".split()\nX = np.array([[int(v) for v in row] for row in patterns])\ny = np.repeat([1, 0], [8, 12])\nvalidation = \"110 100 010 110 000 111 100 001 101 000 011 000\".split()\nX_valid, y_valid = np.array([[int(v) for v in row] for row in validation]), np.repeat([1, 0], 6)\nprint(\"训练 / 验证条数、第一行：\", len(X), len(X_valid), X[0])"
  },
  {
   "id": "train",
   "chapter": 4,
   "title": "② 训练：从计数得到概率表",
   "requires": [
    "data"
   ],
   "task": "运行，用alpha=1核对两类先验与三个词的概率。",
   "explain": "BernoulliNB处理有/无线索，alpha=1是两边各加1的平滑；fit只统计训练记录，不需要训练轮次。工具内部存对数，np.exp把它还原成概率；行按通知0、广告1，列按免费、优惠、会议。",
   "code": "model = BernoulliNB(alpha=1).fit(X, y)\nprior = np.exp(model.class_log_prior_)\np = np.exp(model.feature_log_prob_)\nprint(\"先验（通知、广告）：\", prior)\nprint(\"有词概率（行：通知/广告；列：免费/优惠/会议）：\\n\", p)\nprint(\"无词概率：\\n\", 1 - p)"
  },
  {
   "id": "predict",
   "chapter": 4,
   "title": "③ 手算连乘，再与工具核对",
   "requires": [
    "train"
   ],
   "task": "运行，核对得分与95.6%；只改message为“明天召开会议”，重跑本格。",
   "explain": "有词取p，无词取1−p。np.where逐项选择，prod(axis=1)把每一类的三个因子连乘，再乘该类先验。scores/scores.sum()把两类得分换成总和为1的概率。本格不重新训练。",
   "code": "message = \"免费体验，限时优惠\"\nobserved = np.array([int(word in message) for word in words])\nfactors = np.where(observed == 1, p, 1 - p)\nscores = prior * factors.prod(axis=1)\nprint(\"编码 / 两类得分：\", observed, scores)\nprint(\"手算概率（通知、广告）：\", scores / scores.sum())\nprint(\"工具核对：\", model.predict_proba([observed])[0])\nprint(\"预测（0通知、1广告）：\", model.predict([observed])[0])"
  },
  {
   "id": "compare",
   "chapter": 4,
   "title": "④ 固定验证，比较平滑强度",
   "requires": [
    "data"
   ],
   "task": "运行，对比0.5、1、2三种平滑；保留同一份训练和验证。",
   "explain": "三个候选各自fit训练，predict验证后与真实标签逐条比较，sum数正确条数。这里使用正平滑以避免零概率；不平滑时两类全为0的情况已在正文手算。candidate不覆盖②的model；本格不改③结果。",
   "code": "for alpha in [0.5, 1, 2]:\n    candidate = BernoulliNB(alpha=alpha).fit(X, y)\n    predicted = candidate.predict(X_valid)\n    correct = int((predicted == y_valid).sum())\n    print(\"平滑强度 / 验证正确 / 准确率：\", alpha, correct, \"/\", len(y_valid), f\"{correct / len(y_valid):.1%}\")"
  }
 ],
 "chapters": [
  {
   "title": "一条消息，怎样变成可以统计的线索？",
   "short": "从消息到计数",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">朴素贝叶斯先统计“每一类常出现什么线索”，再根据新消息的线索判断类别。先看清分母，概率就不神秘。</p><p>本课沿用20条训练消息：12条校园通知、8条广告。另留12条不同原文作验证，不参与统计。与第9课的40条消息是不同数据；这里多看两个词，学的是怎样合并线索。</p><p>固定顺序为“免费、优惠、会议”，出现记1，没出现记0。“免费体验，限时优惠”变为[1,1,0]；同一词出现多次也只记1。本课是<b>伯努利朴素贝叶斯</b>，专门处理这样的有/无特征。</p><details class=\"ml-deeper\" id=\"mlb14TrainRecords\"><summary>查看完整20条训练消息与编码</summary><p>用于统计类别比例和线索比例。均为课堂模拟；通知0、广告1；编码始终按免费、优惠、会议排列。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>消息原文</th><th>真实类别</th><th>三个线索</th></tr></thead><tbody><tr><td>1</td><td>免费领取新品，限时优惠</td><td>1 · 广告推广</td><td>1 1 0</td></tr><tr><td>2</td><td>免费体验会员，购物享优惠</td><td>1 · 广告推广</td><td>1 1 0</td></tr><tr><td>3</td><td>免费试用课程，报名有优惠</td><td>1 · 广告推广</td><td>1 1 0</td></tr><tr><td>4</td><td>免费赠送小样，新品优惠中</td><td>1 · 广告推广</td><td>1 1 0</td></tr><tr><td>5</td><td>免费到店体验新产品</td><td>1 · 广告推广</td><td>1 0 0</td></tr><tr><td>6</td><td>免费领取购物礼包</td><td>1 · 广告推广</td><td>1 0 0</td></tr><tr><td>7</td><td>本店优惠活动开始了</td><td>1 · 广告推广</td><td>0 1 0</td></tr><tr><td>8</td><td>新品上架，欢迎选购</td><td>1 · 广告推广</td><td>0 0 0</td></tr><tr><td>9</td><td>明天有免费科普活动</td><td>0 · 校园通知</td><td>1 0 0</td></tr><tr><td>10</td><td>校园免费饮水点位置已更新</td><td>0 · 校园通知</td><td>1 0 0</td></tr><tr><td>11</td><td>图书馆免费借阅规则已发布</td><td>0 · 校园通知</td><td>1 0 0</td></tr><tr><td>12</td><td>周三召开班级会议</td><td>0 · 校园通知</td><td>0 0 1</td></tr><tr><td>13</td><td>学生会会议时间调整</td><td>0 · 校园通知</td><td>0 0 1</td></tr><tr><td>14</td><td>请带笔记本参加会议</td><td>0 · 校园通知</td><td>0 0 1</td></tr><tr><td>15</td><td>校园安全会议安排已发布</td><td>0 · 校园通知</td><td>0 0 1</td></tr><tr><td>16</td><td>志愿者会议地点改到二楼</td><td>0 · 校园通知</td><td>0 0 1</td></tr><tr><td>17</td><td>明天举行升旗仪式</td><td>0 · 校园通知</td><td>0 0 0</td></tr><tr><td>18</td><td>周五社团活动暂停一次</td><td>0 · 校园通知</td><td>0 0 0</td></tr><tr><td>19</td><td>请按时提交实验报告</td><td>0 · 校园通知</td><td>0 0 0</td></tr><tr><td>20</td><td>下周开展消防演练</td><td>0 · 校园通知</td><td>0 0 0</td></tr></tbody></table></div></details><details class=\"ml-deeper\" id=\"mlb14ValidationRecords\"><summary>查看完整12条验证消息与编码</summary><p>只用于比较平滑强度。均为课堂模拟；通知0、广告1；编码始终按免费、优惠、会议排列。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>消息原文</th><th>真实类别</th><th>三个线索</th></tr></thead><tbody><tr><td>101</td><td>今天免费送体验券，购买有优惠</td><td>1 · 广告推广</td><td>1 1 0</td></tr><tr><td>102</td><td>免费试用新款设备</td><td>1 · 广告推广</td><td>1 0 0</td></tr><tr><td>103</td><td>新品优惠，欢迎到店</td><td>1 · 广告推广</td><td>0 1 0</td></tr><tr><td>104</td><td>免费报名优惠讲座</td><td>1 · 广告推广</td><td>1 1 0</td></tr><tr><td>105</td><td>新品发布，马上选购</td><td>1 · 广告推广</td><td>0 0 0</td></tr><tr><td>106</td><td>免费参加优惠说明会议，了解会员价格</td><td>1 · 广告推广</td><td>1 1 1</td></tr><tr><td>107</td><td>免费开放科学教室</td><td>0 · 校园通知</td><td>1 0 0</td></tr><tr><td>108</td><td>下午举行家委会会议</td><td>0 · 校园通知</td><td>0 0 1</td></tr><tr><td>109</td><td>请参加免费科普活动的筹备会议</td><td>0 · 校园通知</td><td>1 0 1</td></tr><tr><td>110</td><td>校车发车时间调整</td><td>0 · 校园通知</td><td>0 0 0</td></tr><tr><td>111</td><td>会议讨论校园商店优惠方案</td><td>0 · 校园通知</td><td>0 1 1</td></tr><tr><td>112</td><td>本周体育课地点调整</td><td>0 · 校园通知</td><td>0 0 0</td></tr></tbody></table></div></details><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>类别</th><th>总条数</th><th>有免费</th><th>有优惠</th><th>有会议</th></tr></thead><tbody><tr><td>校园通知</td><td>12</td><td>3</td><td>0</td><td>5</td></tr><tr><td>广告推广</td><td>8</td><td>6</td><td>5</td><td>0</td></tr></tbody></table></div><h3>1. 先验：还没看线索，原来哪类多？</h3><div class=\"ml-math\" data-tex=\"P(C=0)=\\frac{12}{20}=0.6,\\quad P(C=1)=\\frac8{20}=0.4\">P(C=0)=\\frac{12}{20}=0.6,\\quad P(C=1)=\\frac8{20}=0.4</div><p>C表示类别；0是通知，1是广告。先验是看新消息前，从训练库得到的类别比例。</p><h3>2. 条件概率：先限定一类，再数线索</h3><p>8条广告中6条含“免费”，所以P(有免费｜广告)=6/8=75%；反过来问“含免费中有多少广告”，范围变成6条广告加3条通知，答案是6/9，不能倒着用75%。竖线右边是已经知道的条件。</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}P(\\text{有免费}\\mid C=1)&amp;=\\frac68=0.75\\\\P(\\text{无免费}\\mid C=1)&amp;=\\frac{8-6}{8}=1-0.75=0.25\\end{aligned}\">\\begin{aligned}P(\\text{有免费}\\mid C=1)&amp;=\\frac68=0.75\\\\P(\\text{无免费}\\mid C=1)&amp;=\\frac{8-6}{8}=1-0.75=0.25\\end{aligned}</div><p>“无免费”也有条数，也可以成为线索。上面是原始计数比例；下一节会说明怎样修正训练中恰好为0的比例。</p><div class=\"ml-note\">这里只按字面找词，不理解句意：“没有免费”仍会记为有“免费”。同样编码的消息会得到同样结果，即使它们的真实类别不同。</div>"
  },
  {
   "title": "训练中没见过，为什么不能直接当作不可能？",
   "short": "平滑怎样计算",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">12条通知中没有“优惠”，8条广告中没有“会议”。如果直接用0，之后连乘会把整类得分变成0。</p><p>例如“免费参与优惠说明会议”的编码是[1,1,1]：通知因“有优惠”乘0，广告因“有会议”乘0，两类得分都为0，最后0÷0无法算。本课明确记为“无法归一化”，不随便给一个类别。</p><h3>1. 有、无两边各补一份计数</h3><p>α读作alpha，表示补多少份。某类共Nᴄ条，其中nⱼ,ᴄ条有第j个词；无词有Nᴄ−nⱼ,ᴄ条。有、无各加α，总数就加2α：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\theta_{j,c}&amp;=P(x_j=1\\mid C=c)\\\\&amp;=\\frac{n_{j,c}+\\alpha}{N_c+2\\alpha}\\\\P(x_j=0\\mid C=c)&amp;=\\frac{N_c-n_{j,c}+\\alpha}{N_c+2\\alpha}\\\\&amp;=1-\\theta_{j,c}\\end{aligned}\">\\begin{aligned}\\theta_{j,c}&amp;=P(x_j=1\\mid C=c)\\\\&amp;=\\frac{n_{j,c}+\\alpha}{N_c+2\\alpha}\\\\P(x_j=0\\mid C=c)&amp;=\\frac{N_c-n_{j,c}+\\alpha}{N_c+2\\alpha}\\\\&amp;=1-\\theta_{j,c}\\end{aligned}</div><p>xⱼ是第j个线索的0或1，θ（theta）是平滑后的有词概率。分母加2α是因为每个词只有有、无两种结果；不是有三个词就加3α。补的是计算用计数，没有真的新增消息；本课先验仍为12/20和8/20。</p><h3>2. 代入α=1，把每个数字看明白</h3><div class=\"ml-math\" data-tex=\"\\begin{aligned}P(\\text{有优惠}\\mid\\text{通知})&amp;=\\frac{0+1}{12+2}=\\frac1{14}\\\\P(\\text{无免费}\\mid\\text{广告})&amp;=\\frac{8-6+1}{8+2}=\\frac3{10}\\end{aligned}\">\\begin{aligned}P(\\text{有优惠}\\mid\\text{通知})&amp;=\\frac{0+1}{12+2}=\\frac1{14}\\\\P(\\text{无免费}\\mid\\text{广告})&amp;=\\frac{8-6+1}{8+2}=\\frac3{10}\\end{aligned}</div><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>α=1</th><th>有免费 / 无免费</th><th>有优惠 / 无优惠</th><th>有会议 / 无会议</th></tr></thead><tbody><tr><td>通知</td><td>4/14 / 10/14</td><td>1/14 / 13/14</td><td>6/14 / 8/14</td></tr><tr><td>广告</td><td>7/10 / 3/10</td><td>6/10 / 4/10</td><td>1/10 / 9/10</td></tr></tbody></table></div><details class=\"ml-deeper\"><summary>为什么两边加起来还是1？α大时会怎样？</summary><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\frac{n+\\alpha}{N+2\\alpha}+\\frac{N-n+\\alpha}{N+2\\alpha}&amp;=\\frac{N+2\\alpha}{N+2\\alpha}=1\\\\\\frac{n+\\alpha}{N+2\\alpha}&amp;=\\frac{n/\\alpha+1}{N/\\alpha+2}\\ \\longrightarrow\\ \\frac12\\end{aligned}\">\\begin{aligned}\\frac{n+\\alpha}{N+2\\alpha}+\\frac{N-n+\\alpha}{N+2\\alpha}&amp;=\\frac{N+2\\alpha}{N+2\\alpha}=1\\\\\\frac{n+\\alpha}{N+2\\alpha}&amp;=\\frac{n/\\alpha+1}{N/\\alpha+2}\\ \\longrightarrow\\ \\frac12\\end{aligned}</div><p>第二行取α&gt;0，再让α越来越大；有和无都会靠近1/2，各词的区分作用减弱，类别先验影响相对更大。平滑避免“没见过就判不可能”，但不能补回缺少的信息，也不是越大越好。α=0回到原始计数。</p></details>"
  },
  {
   "title": "三条线索，怎样一步步变成最终概率？",
   "short": "从贝叶斯到连乘",
   "duration": "14分钟",
   "html": "<p class=\"ml-lead\">先给每一类算一个“先验×线索因子”的得分，再除以两类得分之和。下面先推为什么能这么算，再代入数字。</p><h3>1. 从同一个联合概率，推出贝叶斯公式</h3><p>x表示整组线索，如[1,1,0]，不是一条消息的编号。由条件概率定义，在相关分母非零时：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}P(C=c\\mid x)&amp;=\\frac{P(C=c,x)}{P(x)}\\\\P(x\\mid C=c)&amp;=\\frac{P(C=c,x)}{P(C=c)}\\\\\\Rightarrow\\ P(C=c\\mid x)&amp;=\\frac{P(C=c)P(x\\mid C=c)}{P(x)}\\end{aligned}\">\\begin{aligned}P(C=c\\mid x)&amp;=\\frac{P(C=c,x)}{P(x)}\\\\P(x\\mid C=c)&amp;=\\frac{P(C=c,x)}{P(C=c)}\\\\\\Rightarrow\\ P(C=c\\mid x)&amp;=\\frac{P(C=c)P(x\\mid C=c)}{P(x)}\\end{aligned}</div><p>P(C=c,x)是“既属于这一类，又出现这组线索”的联合概率。上面、下面在描述同一件事，所以可以代换。</p><h3>2. “朴素”在哪里？已知类别后，把线索分开算</h3><p>一般的链式关系还要考虑线索之间的影响：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}P(x_1,x_2,x_3\\mid C)&amp;=P(x_1\\mid C)\\\\&amp;\\quad\\times P(x_2\\mid x_1,C)\\\\&amp;\\quad\\times P(x_3\\mid x_1,x_2,C)\\end{aligned}\">\\begin{aligned}P(x_1,x_2,x_3\\mid C)&amp;=P(x_1\\mid C)\\\\&amp;\\quad\\times P(x_2\\mid x_1,C)\\\\&amp;\\quad\\times P(x_3\\mid x_1,x_2,C)\\end{aligned}</div><p>朴素贝叶斯做一个简化：<b>已知类别后，把三个线索视为条件独立</b>。于是后两项不再额外依赖前面的词：</p><div class=\"ml-math\" data-tex=\"P(x\\mid C=c)\\approx\\prod_{j=1}^{3}P(x_j\\mid C=c)\">P(x\\mid C=c)\\approx\\prod_{j=1}^{3}P(x_j\\mid C=c)</div><p>Π表示连乘；“有免费”取θ，“无免费”取1−θ。这里是假设下的近似，不能从训练数据证明免费和优惠互不影响，也不是说词与类别独立。</p><details class=\"ml-deeper\"><summary>用一条式子同时写“有”和“无”</summary><div class=\"ml-math\" data-tex=\"P(x_j\\mid C=c)=\\theta_{j,c}^{x_j}(1-\\theta_{j,c})^{1-x_j}\">P(x_j\\mid C=c)=\\theta_{j,c}^{x_j}(1-\\theta_{j,c})^{1-x_j}</div><p>α&gt;0时两边概率都大于0：若xⱼ=1，式子是θ¹×(1−θ)⁰=θ；若xⱼ=0，则是θ⁰×(1−θ)¹=1−θ。它只是在按0/1选因子，没有多出新概率。</p></details><h3>3. 从两个得分，推出归一化的分母</h3><p>本课只有通知和广告，两类互斥且覆盖全部类别；分别算得分S₀和S₁，再相加作为模型对这组线索的总概率：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}S_c&amp;=P(C=c)\\prod_{j=1}^{3}P(x_j\\mid C=c)\\\\P_{\\rm 模型}(x)&amp;=S_0+S_1\\\\P_{\\rm 模型}(C=c\\mid x)&amp;=\\frac{S_c}{S_0+S_1}\\end{aligned}\">\\begin{aligned}S_c&amp;=P(C=c)\\prod_{j=1}^{3}P(x_j\\mid C=c)\\\\P_{\\rm 模型}(x)&amp;=S_0+S_1\\\\P_{\\rm 模型}(C=c\\mid x)&amp;=\\frac{S_c}{S_0+S_1}\\end{aligned}</div><p>分母对两类相同，用来让最终两项之和为1。S本身不是最终概率；若两项都是0，分母为0便无法归一化。</p><h3>4. 手算“免费体验，限时优惠”</h3><p>固定α=1，编码[1,1,0]：有免费、有优惠、无会议。按第二节表格取三个因子：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}S_0&amp;=\\frac{12}{20}\\times\\frac4{14}\\times\\frac1{14}\\times\\frac8{14}\\\\&amp;\\approx0.006997085\\\\S_1&amp;=\\frac8{20}\\times\\frac7{10}\\times\\frac6{10}\\times\\frac9{10}\\\\&amp;=0.1512\\end{aligned}\">\\begin{aligned}S_0&amp;=\\frac{12}{20}\\times\\frac4{14}\\times\\frac1{14}\\times\\frac8{14}\\\\&amp;\\approx0.006997085\\\\S_1&amp;=\\frac8{20}\\times\\frac7{10}\\times\\frac6{10}\\times\\frac9{10}\\\\&amp;=0.1512\\end{aligned}</div><div class=\"ml-math\" data-tex=\"\\begin{aligned}P_{\\rm 模型}(\\text{广告}\\mid x)&amp;=\\frac{0.1512}{0.006997085+0.1512}\\\\&amp;\\approx0.95577=95.6\\%\\end{aligned}\">\\begin{aligned}P_{\\rm 模型}(\\text{广告}\\mid x)&amp;=\\frac{0.1512}{0.006997085+0.1512}\\\\&amp;\\approx0.95577=95.6\\%\\end{aligned}</div><p>通知约4.4%，广告约95.6%，所以预测广告。95.6%是这个简化模型的后验判断，<b>不是模型准确率</b>，也不能保证现实中每100条这样的消息有96条广告。</p><div id=\"mlb14EvidenceVisual\" data-mlb14-visual-slot=\"evidence\"></div>"
  },
  {
   "title": "算出了概率，还要知道它会在哪里出错",
   "short": "局限与固定验证",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">只有三个有/无线索，模型看不到语气、上下文和目的。平滑能修正零概率，却不能让模型突然读懂句意。</p><p>例如验证中的“新品发布，马上选购”和“校车发车时间调整”都是[0,0,0]，真实类别却不同；模型必须给相同编码同一个判断，至少有一条会错。免费和优惠常一起出现，条件独立的简化还可能重复计算相似证据，使概率过于自信。</p><p>下面用同一20条训练和12条验证比较。训练是统计概率表，验证只检查结果；不能把验证消息加入统计后再说成绩更好。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>平滑α</th><th>验证正确 / 12</th><th>无法归一化</th></tr></thead><tbody><tr><td>0</td><td>8/12</td><td>2</td></tr><tr><td>0.5</td><td>10/12</td><td>0</td></tr><tr><td>1</td><td>10/12</td><td>0</td></tr><tr><td>2</td><td>10/12</td><td>0</td></tr></tbody></table></div><p>不平滑时有2条两类得分都为0，计入12条总数、不算正确；α=0.5、1、2这次都为10/12≈83.3%。本例无法据此说哪一个更好，更不能说平滑越强越准。</p><p>代码使用正平滑的BernoulliNB，工具内部用对数避免大量小数连乘越来越接近0；本课只有3个词，用直接连乘更方便手算。fit是统计，不需要学习率或300轮训练。</p><div class=\"ml-note\">用验证选平滑强度，选好后再用独立测试验收；本课没有独立测试。正文与动画是α=1的固定参考，代码修改后的输出在最后一节查看。</div>"
  },
  {
   "title": "四格短Python，核对概率表与手算",
   "short": "用代码核对",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">数据 → 统计概率表 → 手算与工具核对 → 同一验证比较。代码已经写好，按顺序运行即可。</p><p>记住三个名字：fit从数据统计，predict_proba输出两类概率，predict选类别。代码只保留本课要核对的计算，每格下方解释读法。</p><div id=\"mlb14PythonControls\"></div><div data-mlb14-code-slot=\"data\"></div><div data-mlb14-code-slot=\"train\"></div><div data-mlb14-code-slot=\"predict\"></div><div data-mlb14-code-slot=\"compare\"></div><div id=\"mlb14Reflection\"></div><section class=\"ml-finish\"><h3>学完带走讲义与记录</h3><p>填写并点击“保存这份说明”后，再下载学习记录TXT交给老师。TXT包含题目、学生信息和已保存回答；Notebook保留完整讲义、代码与实际输出。</p><p>客户端无需安装Python，全部资源随网站本地提供。Notebook包含完整讲义、公式、数据、动画步骤、当前代码与真实输出。菜单往返留草稿，刷新重来，需要留存请下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-mlb14-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-mlb14-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reference": {
  "model": {
   "alpha": 1,
   "n": 20,
   "classes": [
    {
     "label": 0,
     "n": 12,
     "prior": 0.6,
     "counts": [
      3,
      0,
      5
     ],
     "probability": [
      0.2857142857142857,
      0.07142857142857142,
      0.42857142857142855
     ]
    },
    {
     "label": 1,
     "n": 8,
     "prior": 0.4,
     "counts": [
      6,
      5,
      0
     ],
     "probability": [
      0.7,
      0.6,
      0.1
     ]
    }
   ]
  },
  "message": "免费体验，限时优惠",
  "prediction": {
   "observed": [
    1,
    1,
    0
   ],
   "classes": [
    {
     "label": 0,
     "prior": 0.6,
     "factors": [
      {
       "word": "免费",
       "present": true,
       "count": 3,
       "numerator": 4,
       "denominator": 14,
       "p": 0.2857142857142857
      },
      {
       "word": "优惠",
       "present": true,
       "count": 0,
       "numerator": 1,
       "denominator": 14,
       "p": 0.07142857142857142
      },
      {
       "word": "会议",
       "present": false,
       "count": 7,
       "numerator": 8,
       "denominator": 14,
       "p": 0.5714285714285714
      }
     ],
     "score": 0.006997084548104954
    },
    {
     "label": 1,
     "prior": 0.4,
     "factors": [
      {
       "word": "免费",
       "present": true,
       "count": 6,
       "numerator": 7,
       "denominator": 10,
       "p": 0.7
      },
      {
       "word": "优惠",
       "present": true,
       "count": 5,
       "numerator": 6,
       "denominator": 10,
       "p": 0.6
      },
      {
       "word": "会议",
       "present": false,
       "count": 8,
       "numerator": 9,
       "denominator": 10,
       "p": 0.9
      }
     ],
     "score": 0.1512
    }
   ],
   "total": 0.15819708454810497,
   "probabilities": [
    0.044230173824583115,
    0.9557698261754168
   ],
   "label": 1,
   "tie": false
  },
  "stages": [
   {
    "observed": [
     1,
     1,
     0
    ],
    "classes": [
     {
      "label": 0,
      "prior": 0.6,
      "factors": [],
      "score": 0.6
     },
     {
      "label": 1,
      "prior": 0.4,
      "factors": [],
      "score": 0.4
     }
    ],
    "total": 1,
    "probabilities": [
     0.6,
     0.4
    ],
    "label": 0,
    "tie": false
   },
   {
    "observed": [
     1,
     1,
     0
    ],
    "classes": [
     {
      "label": 0,
      "prior": 0.6,
      "factors": [
       {
        "word": "免费",
        "present": true,
        "count": 3,
        "numerator": 4,
        "denominator": 14,
        "p": 0.2857142857142857
       }
      ],
      "score": 0.1714285714285714
     },
     {
      "label": 1,
      "prior": 0.4,
      "factors": [
       {
        "word": "免费",
        "present": true,
        "count": 6,
        "numerator": 7,
        "denominator": 10,
        "p": 0.7
       }
      ],
      "score": 0.27999999999999997
     }
    ],
    "total": 0.4514285714285714,
    "probabilities": [
     0.37974683544303794,
     0.620253164556962
    ],
    "label": 1,
    "tie": false
   },
   {
    "observed": [
     1,
     1,
     0
    ],
    "classes": [
     {
      "label": 0,
      "prior": 0.6,
      "factors": [
       {
        "word": "免费",
        "present": true,
        "count": 3,
        "numerator": 4,
        "denominator": 14,
        "p": 0.2857142857142857
       },
       {
        "word": "优惠",
        "present": true,
        "count": 0,
        "numerator": 1,
        "denominator": 14,
        "p": 0.07142857142857142
       }
      ],
      "score": 0.012244897959183671
     },
     {
      "label": 1,
      "prior": 0.4,
      "factors": [
       {
        "word": "免费",
        "present": true,
        "count": 6,
        "numerator": 7,
        "denominator": 10,
        "p": 0.7
       },
       {
        "word": "优惠",
        "present": true,
        "count": 5,
        "numerator": 6,
        "denominator": 10,
        "p": 0.6
       }
      ],
      "score": 0.16799999999999998
     }
    ],
    "total": 0.18024489795918366,
    "probabilities": [
     0.06793478260869565,
     0.9320652173913043
    ],
    "label": 1,
    "tie": false
   },
   {
    "observed": [
     1,
     1,
     0
    ],
    "classes": [
     {
      "label": 0,
      "prior": 0.6,
      "factors": [
       {
        "word": "免费",
        "present": true,
        "count": 3,
        "numerator": 4,
        "denominator": 14,
        "p": 0.2857142857142857
       },
       {
        "word": "优惠",
        "present": true,
        "count": 0,
        "numerator": 1,
        "denominator": 14,
        "p": 0.07142857142857142
       },
       {
        "word": "会议",
        "present": false,
        "count": 7,
        "numerator": 8,
        "denominator": 14,
        "p": 0.5714285714285714
       }
      ],
      "score": 0.006997084548104954
     },
     {
      "label": 1,
      "prior": 0.4,
      "factors": [
       {
        "word": "免费",
        "present": true,
        "count": 6,
        "numerator": 7,
        "denominator": 10,
        "p": 0.7
       },
       {
        "word": "优惠",
        "present": true,
        "count": 5,
        "numerator": 6,
        "denominator": 10,
        "p": 0.6
       },
       {
        "word": "会议",
        "present": false,
        "count": 8,
        "numerator": 9,
        "denominator": 10,
        "p": 0.9
       }
      ],
      "score": 0.1512
     }
    ],
    "total": 0.15819708454810497,
    "probabilities": [
     0.044230173824583115,
     0.9557698261754168
    ],
    "label": 1,
    "tie": false
   }
  ],
  "comparison": [
   {
    "alpha": 0,
    "training": {
     "n": 20,
     "correct": 16,
     "unresolved": 0,
     "accuracy": 0.8,
     "rows": [
      {
       "id": 1,
       "text": "免费领取新品，限时优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 2,
       "text": "免费体验会员，购物享优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 3,
       "text": "免费试用课程，报名有优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 4,
       "text": "免费赠送小样，新品优惠中",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 5,
       "text": "免费到店体验新产品",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 6,
       "text": "免费领取购物礼包",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 7,
       "text": "本店优惠活动开始了",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 8,
       "text": "新品上架，欢迎选购",
       "label": 1,
       "prediction": 0
      },
      {
       "id": 9,
       "text": "明天有免费科普活动",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 10,
       "text": "校园免费饮水点位置已更新",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 11,
       "text": "图书馆免费借阅规则已发布",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 12,
       "text": "周三召开班级会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 13,
       "text": "学生会会议时间调整",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 14,
       "text": "请带笔记本参加会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 15,
       "text": "校园安全会议安排已发布",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 16,
       "text": "志愿者会议地点改到二楼",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 17,
       "text": "明天举行升旗仪式",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 18,
       "text": "周五社团活动暂停一次",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 19,
       "text": "请按时提交实验报告",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 20,
       "text": "下周开展消防演练",
       "label": 0,
       "prediction": 0
      }
     ]
    },
    "validation": {
     "n": 12,
     "correct": 8,
     "unresolved": 2,
     "accuracy": 0.6666666666666666,
     "rows": [
      {
       "id": 101,
       "text": "今天免费送体验券，购买有优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 102,
       "text": "免费试用新款设备",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 103,
       "text": "新品优惠，欢迎到店",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 104,
       "text": "免费报名优惠讲座",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 105,
       "text": "新品发布，马上选购",
       "label": 1,
       "prediction": 0
      },
      {
       "id": 106,
       "text": "免费参加优惠说明会议，了解会员价格",
       "label": 1,
       "prediction": null
      },
      {
       "id": 107,
       "text": "免费开放科学教室",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 108,
       "text": "下午举行家委会会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 109,
       "text": "请参加免费科普活动的筹备会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 110,
       "text": "校车发车时间调整",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 111,
       "text": "会议讨论校园商店优惠方案",
       "label": 0,
       "prediction": null
      },
      {
       "id": 112,
       "text": "本周体育课地点调整",
       "label": 0,
       "prediction": 0
      }
     ]
    }
   },
   {
    "alpha": 0.5,
    "training": {
     "n": 20,
     "correct": 16,
     "unresolved": 0,
     "accuracy": 0.8,
     "rows": [
      {
       "id": 1,
       "text": "免费领取新品，限时优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 2,
       "text": "免费体验会员，购物享优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 3,
       "text": "免费试用课程，报名有优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 4,
       "text": "免费赠送小样，新品优惠中",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 5,
       "text": "免费到店体验新产品",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 6,
       "text": "免费领取购物礼包",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 7,
       "text": "本店优惠活动开始了",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 8,
       "text": "新品上架，欢迎选购",
       "label": 1,
       "prediction": 0
      },
      {
       "id": 9,
       "text": "明天有免费科普活动",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 10,
       "text": "校园免费饮水点位置已更新",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 11,
       "text": "图书馆免费借阅规则已发布",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 12,
       "text": "周三召开班级会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 13,
       "text": "学生会会议时间调整",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 14,
       "text": "请带笔记本参加会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 15,
       "text": "校园安全会议安排已发布",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 16,
       "text": "志愿者会议地点改到二楼",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 17,
       "text": "明天举行升旗仪式",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 18,
       "text": "周五社团活动暂停一次",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 19,
       "text": "请按时提交实验报告",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 20,
       "text": "下周开展消防演练",
       "label": 0,
       "prediction": 0
      }
     ]
    },
    "validation": {
     "n": 12,
     "correct": 10,
     "unresolved": 0,
     "accuracy": 0.8333333333333334,
     "rows": [
      {
       "id": 101,
       "text": "今天免费送体验券，购买有优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 102,
       "text": "免费试用新款设备",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 103,
       "text": "新品优惠，欢迎到店",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 104,
       "text": "免费报名优惠讲座",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 105,
       "text": "新品发布，马上选购",
       "label": 1,
       "prediction": 0
      },
      {
       "id": 106,
       "text": "免费参加优惠说明会议，了解会员价格",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 107,
       "text": "免费开放科学教室",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 108,
       "text": "下午举行家委会会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 109,
       "text": "请参加免费科普活动的筹备会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 110,
       "text": "校车发车时间调整",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 111,
       "text": "会议讨论校园商店优惠方案",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 112,
       "text": "本周体育课地点调整",
       "label": 0,
       "prediction": 0
      }
     ]
    }
   },
   {
    "alpha": 1,
    "training": {
     "n": 20,
     "correct": 16,
     "unresolved": 0,
     "accuracy": 0.8,
     "rows": [
      {
       "id": 1,
       "text": "免费领取新品，限时优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 2,
       "text": "免费体验会员，购物享优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 3,
       "text": "免费试用课程，报名有优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 4,
       "text": "免费赠送小样，新品优惠中",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 5,
       "text": "免费到店体验新产品",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 6,
       "text": "免费领取购物礼包",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 7,
       "text": "本店优惠活动开始了",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 8,
       "text": "新品上架，欢迎选购",
       "label": 1,
       "prediction": 0
      },
      {
       "id": 9,
       "text": "明天有免费科普活动",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 10,
       "text": "校园免费饮水点位置已更新",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 11,
       "text": "图书馆免费借阅规则已发布",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 12,
       "text": "周三召开班级会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 13,
       "text": "学生会会议时间调整",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 14,
       "text": "请带笔记本参加会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 15,
       "text": "校园安全会议安排已发布",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 16,
       "text": "志愿者会议地点改到二楼",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 17,
       "text": "明天举行升旗仪式",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 18,
       "text": "周五社团活动暂停一次",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 19,
       "text": "请按时提交实验报告",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 20,
       "text": "下周开展消防演练",
       "label": 0,
       "prediction": 0
      }
     ]
    },
    "validation": {
     "n": 12,
     "correct": 10,
     "unresolved": 0,
     "accuracy": 0.8333333333333334,
     "rows": [
      {
       "id": 101,
       "text": "今天免费送体验券，购买有优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 102,
       "text": "免费试用新款设备",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 103,
       "text": "新品优惠，欢迎到店",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 104,
       "text": "免费报名优惠讲座",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 105,
       "text": "新品发布，马上选购",
       "label": 1,
       "prediction": 0
      },
      {
       "id": 106,
       "text": "免费参加优惠说明会议，了解会员价格",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 107,
       "text": "免费开放科学教室",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 108,
       "text": "下午举行家委会会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 109,
       "text": "请参加免费科普活动的筹备会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 110,
       "text": "校车发车时间调整",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 111,
       "text": "会议讨论校园商店优惠方案",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 112,
       "text": "本周体育课地点调整",
       "label": 0,
       "prediction": 0
      }
     ]
    }
   },
   {
    "alpha": 2,
    "training": {
     "n": 20,
     "correct": 16,
     "unresolved": 0,
     "accuracy": 0.8,
     "rows": [
      {
       "id": 1,
       "text": "免费领取新品，限时优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 2,
       "text": "免费体验会员，购物享优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 3,
       "text": "免费试用课程，报名有优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 4,
       "text": "免费赠送小样，新品优惠中",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 5,
       "text": "免费到店体验新产品",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 6,
       "text": "免费领取购物礼包",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 7,
       "text": "本店优惠活动开始了",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 8,
       "text": "新品上架，欢迎选购",
       "label": 1,
       "prediction": 0
      },
      {
       "id": 9,
       "text": "明天有免费科普活动",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 10,
       "text": "校园免费饮水点位置已更新",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 11,
       "text": "图书馆免费借阅规则已发布",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 12,
       "text": "周三召开班级会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 13,
       "text": "学生会会议时间调整",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 14,
       "text": "请带笔记本参加会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 15,
       "text": "校园安全会议安排已发布",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 16,
       "text": "志愿者会议地点改到二楼",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 17,
       "text": "明天举行升旗仪式",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 18,
       "text": "周五社团活动暂停一次",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 19,
       "text": "请按时提交实验报告",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 20,
       "text": "下周开展消防演练",
       "label": 0,
       "prediction": 0
      }
     ]
    },
    "validation": {
     "n": 12,
     "correct": 10,
     "unresolved": 0,
     "accuracy": 0.8333333333333334,
     "rows": [
      {
       "id": 101,
       "text": "今天免费送体验券，购买有优惠",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 102,
       "text": "免费试用新款设备",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 103,
       "text": "新品优惠，欢迎到店",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 104,
       "text": "免费报名优惠讲座",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 105,
       "text": "新品发布，马上选购",
       "label": 1,
       "prediction": 0
      },
      {
       "id": 106,
       "text": "免费参加优惠说明会议，了解会员价格",
       "label": 1,
       "prediction": 1
      },
      {
       "id": 107,
       "text": "免费开放科学教室",
       "label": 0,
       "prediction": 1
      },
      {
       "id": 108,
       "text": "下午举行家委会会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 109,
       "text": "请参加免费科普活动的筹备会议",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 110,
       "text": "校车发车时间调整",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 111,
       "text": "会议讨论校园商店优惠方案",
       "label": 0,
       "prediction": 0
      },
      {
       "id": 112,
       "text": "本周体育课地点调整",
       "label": 0,
       "prediction": 0
      }
     ]
    }
   }
  ]
 },
 "reflection": {
  "question": "第1题 · 平滑为什么加2α：训练有8条广告，其中6条含“免费”；12条通知中没有“优惠”。取α=1，请分别算P(无免费|广告)和P(有优惠|通知)，写清分子、分母。分母为什么加2α，而不是因为有3个词就加3α？平滑是否真的增加了训练消息？",
  "application": "第2题 · 没出现的词怎样参与判断：新消息“明天召开会议”按“免费、优惠、会议”编码。α=1时，通知先验0.6，无免费/无优惠/有会议的概率是10/14、13/14、6/14；广告先验0.4，对应是3/10、4/10、1/10。请写出编码、两类得分的连乘式，并归一化得到广告概率（小数可近似）。为什么得分还要除以两类得分之和，而不能只乘出现的“会议”？",
  "reason": "第3题 · 概率高是否就懂了句意：“新品发布，马上选购”和“校车发车时间调整”在本课都编码为[0,0,0]，真实类别却不同。模型能仅凭这三列把两条都分对吗？请说明特征限制。“朴素”又假设已知类别后各线索是什么关系？如果免费和优惠经常一起出现，可能对判断有什么影响？"
 },
 "number": 14,
 "title": "朴素贝叶斯：根据线索判断类别"
}));
