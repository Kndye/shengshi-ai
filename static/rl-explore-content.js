'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.RLExploreContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 number:4,title:'没试过的选择，要不要试？',series:'强化学习与智能决策',
 chapters:[
 {short:'一次结果够吗',title:'第一次只得1分，以后就不选了吗？',duration:'7分钟',html:String.raw`
 <p class="ml-lead">配送机器人已经接过两份订单：A得到3分，B只得到1分。下一次，你会选哪份？如果以后一直选A，还有机会发现B的其他表现吗？</p>
 <p>这一课每次接一份订单，完成后得到一次回报，再重新选择。与第1课不同，这里的订单结果可能随机变化；电脑事先不知道长期平均得分，只能根据已收到的结果估计。</p>
 <div id="rle4TryVisual"></div>
 <p><b>一次结果是一次经历，不是长期表现的保证。</b>例如B两次分别得到1和5，平均是3；即使目前与A相同，也不能断定两者长期一样。尚未试过的选择应标“尚无记录”，不能直接当成0分而排除。本课先给A、B各一条初始经历，后面所有比较都从A=3、B=1出发。</p>`},
 {short:'经历怎样变估计',title:'多试几次，怎样更新判断？',duration:'8分钟',html:String.raw`
 <p class="ml-lead">把同一份订单历次得到的回报相加，再除以尝试次数。这是“根据经历估计”，不是提前知道答案。</p>
 <div class="ml-math" data-tex="\widehat q_n(a)=\frac{G_1+G_2+\cdots+G_n}{n}"></div>
 <p>a表示订单A或B，Gᵢ是选这份订单第i次得到的回报，n只统计这份订单的次数。q上方的小帽子表示估计。比如B先得1、再得5，估计就是(1+5)÷2=3。</p>
 <table class="ml-table"><thead><tr><th>订单</th><th>已有回报（举例）</th><th>次数</th><th>当前平均</th></tr></thead><tbody><tr><th>A</th><td>3、3、3</td><td>3</td><td>9÷3=3</td></tr><tr><th>B</th><td>1、5</td><td>2</td><td>6÷2=3</td></tr></tbody></table>
 <p>不必每次重新相加：原来n−1次的总和就是(n−1)乘旧平均，加上本次回报，再除以新的次数n：</p>
 <div class="ml-math" data-tex="\begin{aligned}\widehat q_n&=\frac{(n-1)\widehat q_{n-1}+G_n}{n}\\&=\widehat q_{n-1}+\frac{G_n-\widehat q_{n-1}}{n}\end{aligned}"></div>
 <p>例：B旧平均1，收到新回报5，新次数n=2，则1+(5−1)÷2=3。<b>新次数包括本次。</b>只有被选中的订单更新，另一份保持原记录。后面代码就使用这条样本平均公式；它还不是Q-learning。</p>`},
 {short:'探索与利用',title:'多数时候按经验，少数时候试一试',duration:'10分钟',html:String.raw`
 <p class="ml-lead"><b>利用</b>是选当前平均回报最高的订单；<b>探索</b>是暂不按排名，随机尝试一种选择。ε-greedy（ε贪心策略）把两者结合起来，ε读“艾普西隆”。</p>
 <p>每次选择前，抽一个0到1之间的随机数u：u&lt;ε就进入随机尝试，否则按当前平均值选。本课两份订单都能参与随机尝试，各占一半；平均值并列时，利用分支约定选A，方便复现。</p>
 <div id="rle4ProbabilityVisual"></div>
 <p>在A当前唯一领先时，选A可以来自两个互不重叠的分支：按经验选A，或者进入探索后又抽中A。因此：</p>
 <div class="ml-math" data-tex="\begin{aligned}P(A)&=(1-\varepsilon)+\varepsilon\times\tfrac12=1-\tfrac{\varepsilon}{2}\\P(B)&=\varepsilon\times\tfrac12\end{aligned}"></div>
 <p>ε=0.2时，选A的概率是0.8+0.2×0.5=0.9，选B是0.1。<b>20%进入探索，不等于20%一定选B。</b>这是每次的概率，10次不保证恰好选9次A、1次B。若以后B领先，利用分支会改选B；上图只讲A领先这一种情况。</p>
 <p>与上课的γ分清：<b>γ决定怎样评价未来奖励，ε决定多大概率进入探索。</b>本课每份订单只有一次完成反馈，不额外调γ。</p>`},
 {short:'同场比较策略',title:'探索多一点，就一定更好吗？',duration:'12分钟',html:String.raw`
 <p class="ml-lead">比较ε=0、0.2、0.5。三组都从A一次3分、B一次1分的初始记录出发，然后各追加60次选择。先单步看清一次选择的过程，再连续运行看累计变化。</p>
 <p>三组使用相同环境：对同一订单的第k次追加尝试，使用同一份预先生成的结果。每次决策用的随机数也按次对应。策略只能看到自己选中后收到的奖励；没有把B的长期平均告诉它。相同条件方便比较，但不保证哪组每次都赢。</p>
 <div id="rle4CompareVisual"></div>
 <details class="rle4-derivation"><summary>展开本例环境规则：长期平均回报从哪里来？</summary><p>以下概率由人设定，用于核对本例：A每次得3分；B有四分之一的概率得1分、四分之三的概率得5分。开头B=1是一条特意选来说明问题的已有经历，不代表B每次第一次都只能得1。</p><div class="ml-math" data-tex="\mathbb E[G\mid A]=3,\qquad\mathbb E[G\mid B]=\tfrac14\times1+\tfrac34\times5=4"></div><p>期望就是按各结果的概率加权平均。4分是B的理论长期平均，<b>不是每次一定领4分</b>；实际每次只领1或5。电脑用经历更新的平均回报，会波动，也不必恰好等于4。</p><p>连续运行里的随机序列可复现；“换一组随机结果”会清空本次比较并生成新序列，不改概率规则。初始两条记录保持相同，累计曲线仅统计后面追加的60次，不含初始3+1。</p></details>
 <p>ε=0只利用初始判断，会一直选A，可能错过长期更好的B。保留探索能给B新机会，但探索也可能抽回较差的选择。<b>探索太少可能错过好选择，太多也会花掉收益；一次比较不能证明某个ε永远最好。</b>本课固定ε，如何逐渐减少探索留到后续讨论。</p>`},
 {short:'代码与独立解释',title:'用短代码核对，再自己解释',duration:'8分钟',html:String.raw`
 <p class="ml-lead">三格25行纯Python：准备可复现的随机数→按ε选择并更新平均→比较三种策略。先直接运行，再把最后一格的0.2改成0.1看看。</p><div id="rle4PythonControls"></div><div data-rle4-code-slot="data"></div><div data-rle4-code-slot="run"></div><div data-rle4-code-slot="compare"></div>
 <p>u用于判定是否探索，v用于探索时随机选A或B，b用于产生B的奖励；三条随机序列分开。stream只是生成0～1的小数，不是在训练。相同seed对应同一组结果，默认23与配图初始比较一致；改配图不会暗中改代码。</p>
 <p>a=0是A，a=1是B。q存平均回报，n含初始经历，counts只统计追加次数。先收到r，再增加次数并更新q。分号只是把两个操作写在同一行；程序每次都重新按当前q选择，没有使用真实长期平均4作为选择答案。</p><p>全部资源随网站和便携版提供，学生电脑无需安装Python。结果来自当前代码的实际运行，不预填；每次run从相同初始经历重新比较。</p><div id="rle4Reflection"></div><section class="ml-finish"><h3>带走讲义和你的回答</h3><p>完成三题并主动保存后，下载TXT交给老师。TXT只含身份、题目和已保存回答；Notebook含讲义公式、当前代码实际输出、参数和已发生的探索记录。菜单切换保留、刷新清空，请及时下载。</p><div class="course-actions"><button type="button" class="course-button primary" data-rle4-action="download">下载本课Notebook .ipynb</button><button type="button" class="course-button secondary" data-rle4-action="notes-download">下载学习记录 .txt</button></div></section>`}
 ],cells:[
 {id:'data',chapter:4,title:'① 准备三条可复现的随机序列',requires:[],task:'先运行，知道u、v、b分别管什么；不用背生成随机数的常数。',explain:'固定编号只是为了重新运行能核对同样结果，不是奖励规律。更换seed会改变具体抽样，不改A、B的概率规则。',code:'seed = 23\ndef stream(s):\n    values = []\n    for _ in range(68):\n        s = s * 48271 % 2147483647\n        values.append(s / 2147483647)\n    return values[8:]\nu, v, b = [stream(seed + k) for k in [0, 104729, 209458]]'},
 {id:'run',chapter:4,title:'② 选择订单，收到奖励，更新平均',requires:['data'],task:'找出探索与利用的两个分支，确认q只有选中订单后才更新。',explain:'初始q为A=3、B=1，各已有一次。B用自己的追加尝试次数取结果，三组对B的第k次追加尝试相同。',code:'def run(epsilon):\n    if not 0 <= epsilon <= 1: raise ValueError("epsilon须在0到1之间")\n    q, n = [3.0, 1.0], [1, 1]\n    counts, total = [0, 0], 0\n    for t in range(60):\n        if u[t] < epsilon:\n            a = 0 if v[t] < 0.5 else 1\n        else:\n            a = 0 if q[0] >= q[1] else 1\n        r = 3 if a == 0 else (1 if b[counts[1]] < 0.25 else 5)\n        counts[a] += 1; total += r\n        n[a] += 1; q[a] += (r - q[a]) / n[a]\n    return counts, q, total'},
 {id:'compare',chapter:4,title:'③ 同样的60次机会，比较三种ε',requires:['data','run'],task:'先核对默认配图结果；再把0.2改成0.1，重新运行本格。',explain:'选择次数只统计新增60次，均值含初始各一次；累计奖励不含初始3+1。不要仅凭一组随机结果宣布某个ε最优。',code:'for epsilon in [0, 0.2, 0.5]:\n    counts, q, total = run(epsilon)\n    print("epsilon=", epsilon, "追加选A/B：", counts, "平均A/B：", [round(x, 4) for x in q])\n    print("追加60次累计奖励：", total)'}
 ],reflection:{question:'第1题 · 只有一次经历：A第一次得3分，B第一次得1分，为什么不能立即断定B长期更差？如果永远只选当前领先的A，会缺少什么信息？',application:'第2题 · 概率怎么计算：A当前唯一领先，ε=0.2，探索时A、B各占一半。请计算选A与选B的概率并解释过程。探索为什么也可能选中A？10次是否一定按9次A、1次B出现？',reason:'第3题 · 怎样判断策略：结合三组追加60次的比较，解释探索太少与太多各有什么代价。为什么不能根据一次累计回报最高就认定某个ε永远最好？ε与上课的γ分别决定什么？'},reference:{initial:{A:[3],B:[1]},expected:{A:3,B:4},B:{low:1,lowProbability:.25,high:5,highProbability:.75},epsilons:[0,.2,.5],additionalTrials:60,defaultSeed:23,main_lines:25,note:'single-decision bandit simplification, fixed initial observations, sample-mean estimates, epsilon-greedy exploration may select the greedy action, no Q-learning or neural network'}
}));
