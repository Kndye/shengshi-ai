'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.MLClusterContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 放入同一份12个位置",
   "requires": [],
   "task": "运行，核对12行、两列坐标，没有类别答案。",
   "explain": "X每行是一个活动点，依次是横、纵坐标。dtype=float允许中心出现小数。这里没有真实类别y；纵坐标也不是分类标签。",
   "code": "import numpy as np\nfrom sklearn.cluster import KMeans\nX = np.array([[1,1],[1,3],[3,1],[3,3],[7,1],[7,3],[9,1],[9,3],[4,7],[5,9],[6,7],[5,8]], dtype=float)\nprint(\"活动点数量 / 坐标列数：\", X.shape)"
  },
  {
   "id": "train",
   "chapter": 4,
   "title": "② 指定起点，得到分组和中心",
   "requires": [
    "data"
   ],
   "task": "运行，核对最终中心和J=20.75；可把起点改成[[1,1],[1,3],[8,6]]再运行。",
   "explain": "n_clusters=3指定K；init给一套初始中心，n_init=1只试这套。algorithm=\"lloyd\"就是交替分配与求均值；tol=0减少提前停止的影响。fit_predict完成计算并返回0/1/2组号，页面叫A/B/C；inertia_是J，不是准确率。",
   "code": "init = np.array([[1, 1], [3, 1], [9, 3]], dtype=float)\nmodel = KMeans(n_clusters=3, init=init, n_init=1, tol=0, random_state=7, algorithm=\"lloyd\")\nlabels = model.fit_predict(X)\ncenters = model.cluster_centers_\nprint(\"每个点的组号：\", labels)\nprint(\"最终中心：\\n\", centers.round(3))\nprint(\"距离平方和J：\", round(model.inertia_, 3))"
  },
  {
   "id": "check",
   "chapter": 4,
   "title": "③ 核对距离、均值和总损失",
   "requires": [
    "train"
   ],
   "task": "运行；将point_index=0改成3，核对第4个点。改②后要重跑本格。",
   "explain": "下标0是第1个点；centers每行一个中心。**2求平方，sum(axis=1)把横纵平方相加。labels==group_id筛出同组点，mean(axis=0)分别求横纵均值；centers[labels]给每个点配上所属中心。",
   "code": "point_index = 0\ngroup_id = labels[point_index]\ndistances2 = ((X[point_index] - centers) ** 2).sum(axis=1)\nmembers = X[labels == group_id]\nprint(\"到各中心的距离平方：\", distances2.round(3))\nprint(\"组内均值 / 模型中心：\", members.mean(axis=0), centers[group_id])\nprint(\"手算总损失 / 工具核对：\", ((X - centers[labels]) ** 2).sum(), model.inertia_)"
  },
  {
   "id": "compare",
   "chapter": 4,
   "title": "④ 比较起点，再比较K",
   "requires": [
    "data"
   ],
   "task": "运行。先看同一K=3的起点差异，再看K=2、3、4的J。",
   "explain": "第一段每次只试一套明确起点；第二段用k-means++偏向选分散的起点，每个K试10套，保留J最小的一套。random_state固定重复过程，不能保证全局最优。candidate不覆盖②的model。",
   "code": "for start in [[[1, 1], [3, 1], [9, 3]], [[1, 1], [1, 3], [8, 6]], [[2, 2], [8, 2], [5, 8]]]:\n    candidate = KMeans(n_clusters=3, init=np.array(start), n_init=1, tol=0, algorithm=\"lloyd\").fit(X)\n    print(\"同K不同起点 / J：\", start, round(candidate.inertia_, 3))\nfor k in [2, 3, 4]:\n    candidate = KMeans(n_clusters=k, init=\"k-means++\", n_init=10, random_state=7, algorithm=\"lloyd\").fit(X)\n    print(\"K / J：\", k, round(candidate.inertia_, 3))"
  }
 ],
 "chapters": [
  {
   "title": "没有类别答案，电脑在学什么？",
   "short": "距离与损失",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">校园有12处活动点，想按位置分组，方便安排志愿者。我们没有告诉电脑“哪处属于哪组”，只提供坐标；这就是聚类。</p><p>K-Means先指定分成K组，再寻找每组的中心。K是组数，Means是均值；它学到的是<b>中心的位置与每个点的归组</b>。A、B、C只是名字，不代表已知类别。</p><details class=\"ml-deeper\" id=\"mlc16DataRecords\"><summary>查看完整12个活动点（数据表与坐标图）</summary><p>均为课堂模拟、相同坐标单位；没有隐藏缩放，也没有类别标签。</p><div class=\"mlc16-data-layout\"><div><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>横坐标x</th><th>纵坐标y</th></tr></thead><tbody><tr><td>1</td><td>1</td><td>1</td></tr><tr><td>2</td><td>1</td><td>3</td></tr><tr><td>3</td><td>3</td><td>1</td></tr><tr><td>4</td><td>3</td><td>3</td></tr><tr><td>5</td><td>7</td><td>1</td></tr><tr><td>6</td><td>7</td><td>3</td></tr><tr><td>7</td><td>9</td><td>1</td></tr><tr><td>8</td><td>9</td><td>3</td></tr><tr><td>9</td><td>4</td><td>7</td></tr><tr><td>10</td><td>5</td><td>9</td></tr><tr><td>11</td><td>6</td><td>7</td></tr><tr><td>12</td><td>5</td><td>8</td></tr></tbody></table></div></div><figure class=\"mlc16-point-map\" data-mlc16-point-map><svg viewBox=\"0 0 560 520\" role=\"img\" aria-label=\"12个未分组活动点的原始坐标，横纵轴均从0到10\"><line x1=\"60\" y1=\"40\" x2=\"60\" y2=\"460\" class=\"mlc16-grid\"/><line x1=\"60\" y1=\"460\" x2=\"480\" y2=\"460\" class=\"mlc16-grid\"/><text x=\"60\" y=\"482\" text-anchor=\"middle\">0</text><text x=\"46\" y=\"465\" text-anchor=\"end\">0</text><line x1=\"144\" y1=\"40\" x2=\"144\" y2=\"460\" class=\"mlc16-grid\"/><line x1=\"60\" y1=\"376\" x2=\"480\" y2=\"376\" class=\"mlc16-grid\"/><text x=\"144\" y=\"482\" text-anchor=\"middle\">2</text><text x=\"46\" y=\"381\" text-anchor=\"end\">2</text><line x1=\"228\" y1=\"40\" x2=\"228\" y2=\"460\" class=\"mlc16-grid\"/><line x1=\"60\" y1=\"292\" x2=\"480\" y2=\"292\" class=\"mlc16-grid\"/><text x=\"228\" y=\"482\" text-anchor=\"middle\">4</text><text x=\"46\" y=\"297\" text-anchor=\"end\">4</text><line x1=\"312\" y1=\"40\" x2=\"312\" y2=\"460\" class=\"mlc16-grid\"/><line x1=\"60\" y1=\"208\" x2=\"480\" y2=\"208\" class=\"mlc16-grid\"/><text x=\"312\" y=\"482\" text-anchor=\"middle\">6</text><text x=\"46\" y=\"213\" text-anchor=\"end\">6</text><line x1=\"396\" y1=\"40\" x2=\"396\" y2=\"460\" class=\"mlc16-grid\"/><line x1=\"60\" y1=\"124\" x2=\"480\" y2=\"124\" class=\"mlc16-grid\"/><text x=\"396\" y=\"482\" text-anchor=\"middle\">8</text><text x=\"46\" y=\"129\" text-anchor=\"end\">8</text><line x1=\"480\" y1=\"40\" x2=\"480\" y2=\"460\" class=\"mlc16-grid\"/><line x1=\"60\" y1=\"40\" x2=\"480\" y2=\"40\" class=\"mlc16-grid\"/><text x=\"480\" y=\"482\" text-anchor=\"middle\">10</text><text x=\"46\" y=\"45\" text-anchor=\"end\">10</text><path d=\"M60,40V460H480\" fill=\"none\" stroke=\"#a293b2\"/><text x=\"270\" y=\"514\" text-anchor=\"middle\">横坐标 x</text><text x=\"20\" y=\"250\" text-anchor=\"middle\" transform=\"rotate(-90 20 250)\">纵坐标 y</text><g><title>1号：(1, 1)</title><circle data-mlc16-map-point=\"1\" data-x=\"1\" data-y=\"1\" cx=\"102\" cy=\"418\" r=\"6\" fill=\"#9474b3\"/><text x=\"113\" y=\"408\" class=\"mlc16-map-label\">1</text></g><g><title>2号：(1, 3)</title><circle data-mlc16-map-point=\"2\" data-x=\"1\" data-y=\"3\" cx=\"102\" cy=\"334\" r=\"6\" fill=\"#9474b3\"/><text x=\"113\" y=\"324\" class=\"mlc16-map-label\">2</text></g><g><title>3号：(3, 1)</title><circle data-mlc16-map-point=\"3\" data-x=\"3\" data-y=\"1\" cx=\"186\" cy=\"418\" r=\"6\" fill=\"#9474b3\"/><text x=\"197\" y=\"408\" class=\"mlc16-map-label\">3</text></g><g><title>4号：(3, 3)</title><circle data-mlc16-map-point=\"4\" data-x=\"3\" data-y=\"3\" cx=\"186\" cy=\"334\" r=\"6\" fill=\"#9474b3\"/><text x=\"197\" y=\"324\" class=\"mlc16-map-label\">4</text></g><g><title>5号：(7, 1)</title><circle data-mlc16-map-point=\"5\" data-x=\"7\" data-y=\"1\" cx=\"354\" cy=\"418\" r=\"6\" fill=\"#9474b3\"/><text x=\"365\" y=\"408\" class=\"mlc16-map-label\">5</text></g><g><title>6号：(7, 3)</title><circle data-mlc16-map-point=\"6\" data-x=\"7\" data-y=\"3\" cx=\"354\" cy=\"334\" r=\"6\" fill=\"#9474b3\"/><text x=\"365\" y=\"324\" class=\"mlc16-map-label\">6</text></g><g><title>7号：(9, 1)</title><circle data-mlc16-map-point=\"7\" data-x=\"9\" data-y=\"1\" cx=\"438\" cy=\"418\" r=\"6\" fill=\"#9474b3\"/><text x=\"449\" y=\"408\" class=\"mlc16-map-label\">7</text></g><g><title>8号：(9, 3)</title><circle data-mlc16-map-point=\"8\" data-x=\"9\" data-y=\"3\" cx=\"438\" cy=\"334\" r=\"6\" fill=\"#9474b3\"/><text x=\"449\" y=\"324\" class=\"mlc16-map-label\">8</text></g><g><title>9号：(4, 7)</title><circle data-mlc16-map-point=\"9\" data-x=\"4\" data-y=\"7\" cx=\"228\" cy=\"166\" r=\"6\" fill=\"#9474b3\"/><text x=\"239\" y=\"156\" class=\"mlc16-map-label\">9</text></g><g><title>10号：(5, 9)</title><circle data-mlc16-map-point=\"10\" data-x=\"5\" data-y=\"9\" cx=\"270\" cy=\"82\" r=\"6\" fill=\"#9474b3\"/><text x=\"281\" y=\"72\" class=\"mlc16-map-label\">10</text></g><g><title>11号：(6, 7)</title><circle data-mlc16-map-point=\"11\" data-x=\"6\" data-y=\"7\" cx=\"312\" cy=\"166\" r=\"6\" fill=\"#9474b3\"/><text x=\"323\" y=\"156\" class=\"mlc16-map-label\">11</text></g><g><title>12号：(5, 8)</title><circle data-mlc16-map-point=\"12\" data-x=\"5\" data-y=\"8\" cx=\"270\" cy=\"124\" r=\"6\" fill=\"#9474b3\"/><text x=\"281\" y=\"114\" class=\"mlc16-map-label\">12</text></g></svg><figcaption>数字与数据表编号对应；全部点用同一种颜色，尚未分组。坐标轴等比例，左下角是(0,0)。</figcaption></figure></div></details><h3>1. 为什么找最近时可以比较距离平方？</h3><p>点p=(x,y)，中心c=(a,b)。横向差和纵向差构成直角三角形，由勾股定理：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}d(p,c)&amp;=\\sqrt{(x-a)^2+(y-b)^2}\\\\d^2(p,c)&amp;=(x-a)^2+(y-b)^2\\end{aligned}\">\\begin{aligned}d(p,c)&amp;=\\sqrt{(x-a)^2+(y-b)^2}\\\\d^2(p,c)&amp;=(x-a)^2+(y-b)^2\\end{aligned}</div><p>距离非负，平方和开平方都不改变大小顺序，所以找最近可直接比d²。例如1号(1,1)到A(2,2)、B(8,2)、C(5,8)：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}d_A^2&amp;=(1-2)^2+(1-2)^2=2\\\\d_B^2&amp;=(1-8)^2+(1-2)^2=50\\\\d_C^2&amp;=(1-5)^2+(1-8)^2=65\\end{aligned}\">\\begin{aligned}d_A^2&amp;=(1-2)^2+(1-2)^2=2\\\\d_B^2&amp;=(1-8)^2+(1-2)^2=50\\\\d_C^2&amp;=(1-5)^2+(1-8)^2=65\\end{aligned}</div><p>2最小，归A。距离相等时本例优先编号较小的中心。注意：这三个中心只用于这次手算；第三节动画的初始中心另外列出。</p><h3>2. 用一个数衡量整份分组有多紧凑</h3><p>把每个点到自己中心的距离平方加起来：</p><div class=\"ml-math\" data-tex=\"J=\\sum_{i=1}^{n}\\|p_i-c_{z_i}\\|^2\">J=\\sum_{i=1}^{n}\\|p_i-c_{z_i}\\|^2</div><p>Σ表示相加，n=12；pᵢ是第i个点，zᵢ是它的组号，c_zᵢ是所属中心；‖·‖²就是横纵差的平方和。J越小，按这个指标越紧凑。Python把J叫inertia_。</p><div class=\"ml-note\">J不是分类准确率，也不是每个人实际步行距离之和；它使用距离平方。选择这个目标后，最合适的中心才是均值，下一节会证明。</div>"
  },
  {
   "title": "新中心为什么一定取平均？",
   "short": "把均值推出来",
   "duration": "14分钟",
   "html": "<p class=\"ml-lead\">先固定“谁与谁一组”，只问中心放哪里最好。答案不是凭感觉：把距离平方和展开，就能看出均值为什么使它最小。</p><h3>1. 先算左下这4个点</h3><p>固定(1,1)、(1,3)、(3,1)、(3,3)一组，中心记(a,b)。每个坐标都要计算：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}J(a,b)&amp;=2(1-a)^2+2(3-a)^2\\\\&amp;\\quad+2(1-b)^2+2(3-b)^2\\end{aligned}\">\\begin{aligned}J(a,b)&amp;=2(1-a)^2+2(3-a)^2\\\\&amp;\\quad+2(1-b)^2+2(3-b)^2\\end{aligned}</div><p>为什么有系数2？横坐标1、3各出现两次，纵坐标1、3也各出现两次。先展开横坐标部分，再配方：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}2(1-a)^2+2(3-a)^2&amp;=2(a^2-2a+1)\\\\&amp;\\quad+2(a^2-6a+9)\\\\&amp;=4a^2-16a+20\\\\&amp;=4(a-2)^2+4\\end{aligned}\">\\begin{aligned}2(1-a)^2+2(3-a)^2&amp;=2(a^2-2a+1)\\\\&amp;\\quad+2(a^2-6a+9)\\\\&amp;=4a^2-16a+20\\\\&amp;=4(a-2)^2+4\\end{aligned}</div><p>纵坐标同理，得到4(b−2)²+4，两部分合起来：</p><div class=\"ml-math\" data-tex=\"J(a,b)=4(a-2)^2+4(b-2)^2+8\">J(a,b)=4(a-2)^2+4(b-2)^2+8</div><p>平方不小于0，a=b=2时两项都为0，最小J=8。这个(2,2)正是横纵坐标各自的平均：(1+1+3+3)/4=2。中心(1,1)的J=16，移到均值便降为8。</p><h3>2. 一般的一组点，也是这个道理</h3><p>将本组n个点的均值记作p̄=(p₁+…+pₙ)/n。把“点到任意中心的差”拆成两段：</p><div class=\"ml-math\" data-tex=\"p_i-c=(p_i-\\bar p)+(\\bar p-c)\">p_i-c=(p_i-\\bar p)+(\\bar p-c)</div><p>用‖u+v‖²=‖u‖²+2u·v+‖v‖²展开，再把所有点相加：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\sum_i\\|p_i-c\\|^2&amp;=\\sum_i\\|p_i-\\bar p\\|^2\\\\&amp;\\quad+2\\Big[\\sum_i(p_i-\\bar p)\\Big]\\cdot(\\bar p-c)\\\\&amp;\\quad+n\\|\\bar p-c\\|^2\\\\\\sum_i(p_i-\\bar p)&amp;=\\sum_i p_i-n\\bar p=0\\end{aligned}\">\\begin{aligned}\\sum_i\\|p_i-c\\|^2&amp;=\\sum_i\\|p_i-\\bar p\\|^2\\\\&amp;\\quad+2\\Big[\\sum_i(p_i-\\bar p)\\Big]\\cdot(\\bar p-c)\\\\&amp;\\quad+n\\|\\bar p-c\\|^2\\\\\\sum_i(p_i-\\bar p)&amp;=\\sum_i p_i-n\\bar p=0\\end{aligned}</div><p>中间项因此为0。第一项不随中心c变化，最后一项不小于0，所以：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\sum_i\\|p_i-c\\|^2&amp;=\\sum_i\\|p_i-\\bar p\\|^2+n\\|c-\\bar p\\|^2\\\\&amp;\\ge\\sum_i\\|p_i-\\bar p\\|^2\\end{aligned}\">\\begin{aligned}\\sum_i\\|p_i-c\\|^2&amp;=\\sum_i\\|p_i-\\bar p\\|^2+n\\|c-\\bar p\\|^2\\\\&amp;\\ge\\sum_i\\|p_i-\\bar p\\|^2\\end{aligned}</div><p>非空的一组中，只有c=p̄使最后一项为0。因此横、纵坐标分别求平均，就是最好的中心；中心不必落在某个已有点上。</p><details class=\"ml-deeper\"><summary>也可以用导数得到同一个结果</summary><p>只看横坐标，n&gt;0时：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}F(a)&amp;=\\sum_i(x_i-a)^2\\\\F&#39;(a)&amp;=2\\sum_i(a-x_i)=2na-2\\sum_i x_i\\\\F&#39;(a)=0&amp;\\Rightarrow a=\\frac1n\\sum_i x_i\\\\F&#39;&#39;(a)&amp;=2n&gt;0\\end{aligned}\">\\begin{aligned}F(a)&amp;=\\sum_i(x_i-a)^2\\\\F&#39;(a)&amp;=2\\sum_i(a-x_i)=2na-2\\sum_i x_i\\\\F&#39;(a)=0&amp;\\Rightarrow a=\\frac1n\\sum_i x_i\\\\F&#39;&#39;(a)&amp;=2n&gt;0\\end{aligned}</div><p>二阶导数为正，说明是最小点。纵坐标同理；这只是另一种证明，不需要用梯度下降慢慢寻找均值。</p></details>"
  },
  {
   "title": "为什么要反复分组、移动中心？",
   "short": "交替迭代的依据",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">中心决定分组，分组又决定均值。K-Means把这个相互依赖的问题拆成两步，交替解决。</p><h3>1. 固定中心：每个点选最近的一个</h3><p>选更近中心，只改变这个点的那一项，不会让它的距离平方变大。因此重新分组后总J不增加：</p><div class=\"ml-math\" data-tex=\"J(z^{t+1},c^t)\\le J(z^t,c^t)\">J(z^{t+1},c^t)\\le J(z^t,c^t)</div><p>上标t是步骤编号，不是乘方；z表示整份归组，c表示所有中心。这里保留cᵗ不动，只改变z。</p><h3>2. 固定分组：每组中心移到均值</h3><p>第二节已证明每个非空组的平方和在均值处最小，所以移完中心仍不增加J：</p><div class=\"ml-math\" data-tex=\"J(z^{t+1},c^{t+1})\\le J(z^{t+1},c^t)\">J(z^{t+1},c^{t+1})\\le J(z^{t+1},c^t)</div><p>两步合起来，J只能下降或不变。重新分组后可能有点换组，再按新组求均值；一直重复，到归组稳定。<b>一次分配样本不等于移动中心</b>，下图将两件事分开显示。</p><p>本次固定K=3，初始A(1,1)、B(3,1)、C(9,3)。第一次分配J=179；只把三组中心移到均值，J≈105.905。继续交替，最后J=20.75。</p><div id=\"mlc16IterationVisual\" data-mlc16-visual-slot=\"iteration\"></div><details class=\"ml-deeper\"><summary>空组、停止条件与工具显示次数</summary><p>如果某组没有点，就没有可求的均值。本配图的三套示例都没有空组；教学计算遇到空组保留原中心，工具可能重新安排中心，不能把两种处理当成同一过程。</p><p>严格数学下，固定分组后均值唯一；中心改变会降低J，再加有限种分组和固定的平局处理，交替过程会稳定。实际工具还设容差和最大次数。图中逐次显示“分配”与“移动”的半步；工具n_iter_按完整迭代计数，不能直接拿来当动画按钮次数。</p></details>"
  },
  {
   "title": "损失下降了，为什么还要换起点、比较K？",
   "short": "起点与K的局限",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">每一步都更好，只说明沿这次起点走得通；它不保证找遍所有分组。稳定也可能停在较差的一处。</p><h3>1. 同一K，起点不同，终点可能不同</h3><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>K=3的初始中心</th><th>最终J</th></tr></thead><tbody><tr><td>(1,1)、(3,1)、(9,3)</td><td>20.75</td></tr><tr><td>(1,1)、(1,3)、(8,6)</td><td>100.875</td></tr><tr><td>(2,2)、(8,2)、(5,8)</td><td>20.75</td></tr></tbody></table></div><p>第二套起点停在J=100.875；第一、第三套都是20.75。第三套的B、C组名与第一套不同，但点实际聚在一起的关系相同。<b>组号换了，不代表分组变了。</b></p><p>可多试几套起点，比较同一K的J；k-means++倾向选择分散起点，再多次尝试通常更可靠，仍不保证全局最小。</p><h3>2. 为什么不能只选J最小的K？</h3><p>组数更多，可以把原组切得更细。若允许增加中心，原K组的方案仍可由K+1个中心保留或改进，因此理论上的最佳值满足：</p><div class=\"ml-math\" data-tex=\"J^*_{K+1}\\le J^*_K\">J^*_{K+1}\\le J^*_K</div><p>星号表示所有可能分组中最小的J；实际算法可能停在局部结果，不保证每次试出来都按K下降。本站工具固定随机编号7，每个K尝试10套起点，参考结果为：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>K</th><th>本次距离平方和J</th></tr></thead><tbody><tr><td>2</td><td>92.75</td></tr><tr><td>3</td><td>20.75</td></tr><tr><td>4</td><td>16.75</td></tr></tbody></table></div><p>K=3到4仍下降，但可能只把原来一团拆细；若K等于12，每个点独占一个中心，J可为0，分组却未必有用。因此要结合用途、组数成本和形状，不能把J最小直接当成“最好”。</p><div class=\"ml-note\">这里没有真实类别，不显示分类准确率，也没有监督学习的验证选参试卷。K-Means按欧氏距离偏好紧凑的团；单位悬殊、离群点或弯曲形状会影响结果。本例两列同单位。固定参考由本地scikit-learn 1.6.1实际核对，代码修改不改变正文表格。</div>"
  },
  {
   "title": "四格短Python，核对每个关键结论",
   "short": "用代码核对",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">数据 → 分组与中心 → 距离、均值、损失 → 起点与K。代码已写好，按顺序运行。</p><p>fit_predict返回组号，cluster_centers_给中心，inertia_给J。代码只核对本课需要的计算；配图说明过程，Python显示当前代码的真实结果。</p><div id=\"mlc16PythonControls\"></div><div data-mlc16-code-slot=\"data\"></div><div data-mlc16-code-slot=\"train\"></div><div data-mlc16-code-slot=\"check\"></div><div data-mlc16-code-slot=\"compare\"></div><div id=\"mlc16Reflection\"></div><section class=\"ml-finish\"><h3>学完带走讲义与记录</h3><p>完成三题并点击“保存这份说明”后，再下载学习记录TXT交给老师。TXT包含题目、选填学生信息和已保存回答；Notebook保留完整讲义、代码与实际输出。</p><p>客户端无需安装Python，全部运行资源随网站本地提供。Notebook含完整正文、推导、数据、配图当前步骤、代码与实际输出；菜单往返留草稿，刷新重来，需要留存请下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-mlc16-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-mlc16-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reference": {
  "frames": [
   {
    "k": 3,
    "preset": 0,
    "initial": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "centers": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "labels": null,
    "previousCenters": null,
    "phase": "assign",
    "last": null,
    "assignments": 0,
    "updates": 0,
    "trace": [],
    "done": false,
    "empty": []
   },
   {
    "k": 3,
    "preset": 0,
    "initial": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "centers": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "labels": [
     0,
     0,
     1,
     1,
     2,
     2,
     2,
     2,
     1,
     2,
     2,
     2
    ],
    "previousCenters": null,
    "phase": "update",
    "last": "assign",
    "assignments": 1,
    "updates": 0,
    "trace": [
     {
      "action": "assign",
      "assignments": 1,
      "updates": 0,
      "j": 179
     }
    ],
    "done": false,
    "empty": []
   },
   {
    "k": 3,
    "preset": 0,
    "initial": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "centers": [
     {
      "x": 1,
      "y": 2
     },
     {
      "x": 3.3333333333333335,
      "y": 3.6666666666666665
     },
     {
      "x": 6.857142857142857,
      "y": 4.571428571428571
     }
    ],
    "labels": [
     0,
     0,
     1,
     1,
     2,
     2,
     2,
     2,
     1,
     2,
     2,
     2
    ],
    "previousCenters": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "phase": "assign",
    "last": "update",
    "assignments": 1,
    "updates": 1,
    "trace": [
     {
      "action": "assign",
      "assignments": 1,
      "updates": 0,
      "j": 179
     },
     {
      "action": "update",
      "assignments": 1,
      "updates": 1,
      "j": 105.9047619047619
     }
    ],
    "done": false,
    "empty": []
   },
   {
    "k": 3,
    "preset": 0,
    "initial": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "centers": [
     {
      "x": 1,
      "y": 2
     },
     {
      "x": 3.3333333333333335,
      "y": 3.6666666666666665
     },
     {
      "x": 6.857142857142857,
      "y": 4.571428571428571
     }
    ],
    "labels": [
     0,
     0,
     0,
     1,
     2,
     2,
     2,
     2,
     1,
     2,
     2,
     2
    ],
    "previousCenters": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "phase": "update",
    "last": "assign",
    "assignments": 2,
    "updates": 1,
    "trace": [
     {
      "action": "assign",
      "assignments": 1,
      "updates": 0,
      "j": 179
     },
     {
      "action": "update",
      "assignments": 1,
      "updates": 1,
      "j": 105.9047619047619
     },
     {
      "action": "assign",
      "assignments": 2,
      "updates": 1,
      "j": 103.68253968253968
     }
    ],
    "done": false,
    "empty": []
   },
   {
    "k": 3,
    "preset": 0,
    "initial": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "centers": [
     {
      "x": 1.6666666666666667,
      "y": 1.6666666666666667
     },
     {
      "x": 3.5,
      "y": 5
     },
     {
      "x": 6.857142857142857,
      "y": 4.571428571428571
     }
    ],
    "labels": [
     0,
     0,
     0,
     1,
     2,
     2,
     2,
     2,
     1,
     2,
     2,
     2
    ],
    "previousCenters": [
     {
      "x": 1,
      "y": 2
     },
     {
      "x": 3.3333333333333335,
      "y": 3.6666666666666665
     },
     {
      "x": 6.857142857142857,
      "y": 4.571428571428571
     }
    ],
    "phase": "assign",
    "last": "update",
    "assignments": 2,
    "updates": 2,
    "trace": [
     {
      "action": "assign",
      "assignments": 1,
      "updates": 0,
      "j": 179
     },
     {
      "action": "update",
      "assignments": 1,
      "updates": 1,
      "j": 105.9047619047619
     },
     {
      "action": "assign",
      "assignments": 2,
      "updates": 1,
      "j": 103.68253968253968
     },
     {
      "action": "update",
      "assignments": 2,
      "updates": 2,
      "j": 98.4047619047619
     }
    ],
    "done": false,
    "empty": []
   },
   {
    "k": 3,
    "preset": 0,
    "initial": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "centers": [
     {
      "x": 1.6666666666666667,
      "y": 1.6666666666666667
     },
     {
      "x": 3.5,
      "y": 5
     },
     {
      "x": 6.857142857142857,
      "y": 4.571428571428571
     }
    ],
    "labels": [
     0,
     0,
     0,
     0,
     2,
     2,
     2,
     2,
     1,
     1,
     2,
     1
    ],
    "previousCenters": [
     {
      "x": 1,
      "y": 2
     },
     {
      "x": 3.3333333333333335,
      "y": 3.6666666666666665
     },
     {
      "x": 6.857142857142857,
      "y": 4.571428571428571
     }
    ],
    "phase": "update",
    "last": "assign",
    "assignments": 3,
    "updates": 2,
    "trace": [
     {
      "action": "assign",
      "assignments": 1,
      "updates": 0,
      "j": 179
     },
     {
      "action": "update",
      "assignments": 1,
      "updates": 1,
      "j": 105.9047619047619
     },
     {
      "action": "assign",
      "assignments": 2,
      "updates": 1,
      "j": 103.68253968253968
     },
     {
      "action": "update",
      "assignments": 2,
      "updates": 2,
      "j": 98.4047619047619
     },
     {
      "action": "assign",
      "assignments": 3,
      "updates": 2,
      "j": 88.94501133786848
     }
    ],
    "done": false,
    "empty": []
   },
   {
    "k": 3,
    "preset": 0,
    "initial": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "centers": [
     {
      "x": 2,
      "y": 2
     },
     {
      "x": 4.666666666666667,
      "y": 8
     },
     {
      "x": 7.6,
      "y": 3
     }
    ],
    "labels": [
     0,
     0,
     0,
     0,
     2,
     2,
     2,
     2,
     1,
     1,
     2,
     1
    ],
    "previousCenters": [
     {
      "x": 1.6666666666666667,
      "y": 1.6666666666666667
     },
     {
      "x": 3.5,
      "y": 5
     },
     {
      "x": 6.857142857142857,
      "y": 4.571428571428571
     }
    ],
    "phase": "assign",
    "last": "update",
    "assignments": 3,
    "updates": 3,
    "trace": [
     {
      "action": "assign",
      "assignments": 1,
      "updates": 0,
      "j": 179
     },
     {
      "action": "update",
      "assignments": 1,
      "updates": 1,
      "j": 105.9047619047619
     },
     {
      "action": "assign",
      "assignments": 2,
      "updates": 1,
      "j": 103.68253968253968
     },
     {
      "action": "update",
      "assignments": 2,
      "updates": 2,
      "j": 98.4047619047619
     },
     {
      "action": "assign",
      "assignments": 3,
      "updates": 2,
      "j": 88.94501133786848
     },
     {
      "action": "update",
      "assignments": 3,
      "updates": 3,
      "j": 41.866666666666674
     }
    ],
    "done": false,
    "empty": []
   },
   {
    "k": 3,
    "preset": 0,
    "initial": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "centers": [
     {
      "x": 2,
      "y": 2
     },
     {
      "x": 4.666666666666667,
      "y": 8
     },
     {
      "x": 7.6,
      "y": 3
     }
    ],
    "labels": [
     0,
     0,
     0,
     0,
     2,
     2,
     2,
     2,
     1,
     1,
     1,
     1
    ],
    "previousCenters": [
     {
      "x": 1.6666666666666667,
      "y": 1.6666666666666667
     },
     {
      "x": 3.5,
      "y": 5
     },
     {
      "x": 6.857142857142857,
      "y": 4.571428571428571
     }
    ],
    "phase": "update",
    "last": "assign",
    "assignments": 4,
    "updates": 3,
    "trace": [
     {
      "action": "assign",
      "assignments": 1,
      "updates": 0,
      "j": 179
     },
     {
      "action": "update",
      "assignments": 1,
      "updates": 1,
      "j": 105.9047619047619
     },
     {
      "action": "assign",
      "assignments": 2,
      "updates": 1,
      "j": 103.68253968253968
     },
     {
      "action": "update",
      "assignments": 2,
      "updates": 2,
      "j": 98.4047619047619
     },
     {
      "action": "assign",
      "assignments": 3,
      "updates": 2,
      "j": 88.94501133786848
     },
     {
      "action": "update",
      "assignments": 3,
      "updates": 3,
      "j": 41.866666666666674
     },
     {
      "action": "assign",
      "assignments": 4,
      "updates": 3,
      "j": 26.084444444444447
     }
    ],
    "done": false,
    "empty": []
   },
   {
    "k": 3,
    "preset": 0,
    "initial": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "centers": [
     {
      "x": 2,
      "y": 2
     },
     {
      "x": 5,
      "y": 7.75
     },
     {
      "x": 8,
      "y": 2
     }
    ],
    "labels": [
     0,
     0,
     0,
     0,
     2,
     2,
     2,
     2,
     1,
     1,
     1,
     1
    ],
    "previousCenters": [
     {
      "x": 2,
      "y": 2
     },
     {
      "x": 4.666666666666667,
      "y": 8
     },
     {
      "x": 7.6,
      "y": 3
     }
    ],
    "phase": "assign",
    "last": "update",
    "assignments": 4,
    "updates": 4,
    "trace": [
     {
      "action": "assign",
      "assignments": 1,
      "updates": 0,
      "j": 179
     },
     {
      "action": "update",
      "assignments": 1,
      "updates": 1,
      "j": 105.9047619047619
     },
     {
      "action": "assign",
      "assignments": 2,
      "updates": 1,
      "j": 103.68253968253968
     },
     {
      "action": "update",
      "assignments": 2,
      "updates": 2,
      "j": 98.4047619047619
     },
     {
      "action": "assign",
      "assignments": 3,
      "updates": 2,
      "j": 88.94501133786848
     },
     {
      "action": "update",
      "assignments": 3,
      "updates": 3,
      "j": 41.866666666666674
     },
     {
      "action": "assign",
      "assignments": 4,
      "updates": 3,
      "j": 26.084444444444447
     },
     {
      "action": "update",
      "assignments": 4,
      "updates": 4,
      "j": 20.75
     }
    ],
    "done": false,
    "empty": []
   },
   {
    "k": 3,
    "preset": 0,
    "initial": [
     {
      "x": 1,
      "y": 1
     },
     {
      "x": 3,
      "y": 1
     },
     {
      "x": 9,
      "y": 3
     }
    ],
    "centers": [
     {
      "x": 2,
      "y": 2
     },
     {
      "x": 5,
      "y": 7.75
     },
     {
      "x": 8,
      "y": 2
     }
    ],
    "labels": [
     0,
     0,
     0,
     0,
     2,
     2,
     2,
     2,
     1,
     1,
     1,
     1
    ],
    "previousCenters": [
     {
      "x": 2,
      "y": 2
     },
     {
      "x": 4.666666666666667,
      "y": 8
     },
     {
      "x": 7.6,
      "y": 3
     }
    ],
    "phase": "done",
    "last": "assign",
    "assignments": 5,
    "updates": 4,
    "trace": [
     {
      "action": "assign",
      "assignments": 1,
      "updates": 0,
      "j": 179
     },
     {
      "action": "update",
      "assignments": 1,
      "updates": 1,
      "j": 105.9047619047619
     },
     {
      "action": "assign",
      "assignments": 2,
      "updates": 1,
      "j": 103.68253968253968
     },
     {
      "action": "update",
      "assignments": 2,
      "updates": 2,
      "j": 98.4047619047619
     },
     {
      "action": "assign",
      "assignments": 3,
      "updates": 2,
      "j": 88.94501133786848
     },
     {
      "action": "update",
      "assignments": 3,
      "updates": 3,
      "j": 41.866666666666674
     },
     {
      "action": "assign",
      "assignments": 4,
      "updates": 3,
      "j": 26.084444444444447
     },
     {
      "action": "update",
      "assignments": 4,
      "updates": 4,
      "j": 20.75
     },
     {
      "action": "assign",
      "assignments": 5,
      "updates": 4,
      "j": 20.75
     }
    ],
    "done": true,
    "empty": []
   }
  ],
  "starts": [
   {
    "k": 3,
    "preset": 0,
    "centers": [
     [
      2,
      2
     ],
     [
      5,
      7.75
     ],
     [
      8,
      2
     ]
    ],
    "labels": [
     0,
     0,
     0,
     0,
     2,
     2,
     2,
     2,
     1,
     1,
     1,
     1
    ],
    "loss": 20.75,
    "iterations": 5
   },
   {
    "k": 3,
    "preset": 1,
    "centers": [
     [
      2,
      1
     ],
     [
      2,
      3
     ],
     [
      6.5,
      4.875
     ]
    ],
    "labels": [
     0,
     1,
     0,
     1,
     2,
     2,
     2,
     2,
     2,
     2,
     2,
     2
    ],
    "loss": 100.875,
    "iterations": 2
   },
   {
    "k": 3,
    "preset": 2,
    "centers": [
     [
      2,
      2
     ],
     [
      8,
      2
     ],
     [
      5,
      7.75
     ]
    ],
    "labels": [
     0,
     0,
     0,
     0,
     1,
     1,
     1,
     1,
     2,
     2,
     2,
     2
    ],
    "loss": 20.75,
    "iterations": 2
   }
  ],
  "comparison": [
   {
    "k": 2,
    "centers": [
     [
      5,
      7.75
     ],
     [
      5,
      2
     ]
    ],
    "labels": [
     1,
     1,
     1,
     1,
     1,
     1,
     1,
     1,
     0,
     0,
     0,
     0
    ],
    "loss": 92.75
   },
   {
    "k": 3,
    "centers": [
     [
      2,
      2
     ],
     [
      5,
      7.75
     ],
     [
      8,
      2
     ]
    ],
    "labels": [
     0,
     0,
     0,
     0,
     2,
     2,
     2,
     2,
     1,
     1,
     1,
     1
    ],
    "loss": 20.75
   },
   {
    "k": 4,
    "centers": [
     [
      2,
      1
     ],
     [
      5,
      7.75
     ],
     [
      8,
      2
     ],
     [
      2,
      3
     ]
    ],
    "labels": [
     0,
     3,
     0,
     3,
     2,
     2,
     2,
     2,
     1,
     1,
     1,
     1
    ],
    "loss": 16.75
   }
  ],
  "sklearn": "1.6.1"
 },
 "reflection": {
  "question": "第1题 · 分组和移动有什么区别：点(1,1)到A(2,2)、B(8,2)、C(5,8)的距离平方各是多少，应分给谁？固定这三个中心，重新分配样本时哪些量改变、哪些不变？为什么这一步不会让距离平方和J增加？",
  "application": "第2题 · 中心为什么取平均：固定(1,1)、(1,3)、(3,1)、(3,3)为一组，请求均值中心，并比较中心在(1,1)和均值处时的J。结合本课的配方或平方和分解，说明均值为什么使本组J最小，而不只是“看起来在中间”。",
  "reason": "第3题 · 损失小就一定更好吗：同一12点、K=3，两套起点最终J分别为20.75和100.875；K=4的另一次结果为16.75。同K时会优先考虑哪个结果？能否据此说K=4一定更合适，或者每步J下降就保证全局最优？请分别说明理由；若只交换A、B组名，分组是否改变？"
 },
 "number": 16,
 "title": "K-Means：没有答案怎样分组？"
}));
