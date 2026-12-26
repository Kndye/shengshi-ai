'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.RLBellmanContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 number:6,title:'未来收益，怎样传回现在？',series:'强化学习与智能决策',
 chapters:[
 {short:'眼前只有扣分',title:'眼前只有−0.2，为什么仍有正的价值？',duration:'7分钟',html:String.raw`
 <p class="ml-lead">沿用第5课送书任务，在校园路口前再加一个出发点。眼前走一步只有−0.2，但路口之后可能完成转交。出发点的价值，怎样把这些后续考虑进去？</p><div id="rlb6RulesVisual"></div>
 <table class="ml-table"><thead><tr><th>当前状态</th><th>策略规定怎样选</th><th>动作奖励与下一状态</th></tr></thead><tbody><tr><th>出发点</th><td>总是走到路口</td><td>−0.2 → 校园路口</td></tr><tr><th>校园路口</th><td>就近转交、走到前厅各占一半</td><td>就近：＋2 → 终止；前厅：−0.2 → 图书馆前厅</td></tr><tr><th>图书馆前厅</th><td>总是柜台送达</td><td>＋5 → 终止</td></tr><tr><th>终止状态</th><td>回合结束，没有后续动作</td><td>没有后续奖励，V=0</td></tr></tbody></table>
 <p>本课<b>策略固定</b>，只评价这套走法。第5课的自助点动作仍可存在，但当前策略选择概率为0，不参与本课计算，因此图中只画会用到的动作。每步时间间隔相同，γ固定0.9，完成奖励不叠加移动扣分；普通状态始终携书。</p><p>规则和概率已经公开，程序借它们算价值，不需要实际配送采样，也没有在寻找更优策略。<b>价值传回来，不是提前领奖</b>，而是用后续评价帮助判断现在。</p>`},
 {short:'把回报拆成两段',title:'当前价值，怎样借助下一状态价值？',duration:'10分钟',html:String.raw`
 <p class="ml-lead">第3课把回报拆成“下一步奖励＋打折后的剩余回报”。第5课又说明，价值是按照指定策略计算的平均回报。把两件事连起来，就能少展开一层未来路线。</p>
 <div class="ml-math" data-tex="G_t=r_{t+1}+\gamma G_{t+1}"></div>
 <p>先指定在s做动作a。本课给定动作后，奖励r(s,a)和下一状态s′都是确定的；到s′之后继续按π走，剩余回报的平均值正是Vπ(s′)。对上式求平均：</p>
 <div class="ml-math" data-tex="\begin{aligned}Q_\pi(s,a)&=\mathbb E_\pi[r(s,a)+\gamma G_{t+1}\mid s,a]\\&=r(s,a)+\gamma V_\pi(s')\end{aligned}"></div>
 <p>再按当前策略选择动作的概率加权。π(a｜s)是处在s时选动作a的概率，不是训练准确率：</p>
 <div class="ml-math" data-tex="V_\pi(s)=\sum_a\pi(a\mid s)\big[r(s,a)+\gamma V_\pi(s')\big]"></div>
 <p>这叫<b>贝尔曼期望方程</b>。大白话：先考虑本步怎样选，再把“本步奖励＋打折后的后续价值”按选择概率合起来。这里评价当前π，<b>不能直接取最大值</b>。</p>
 <details class="rlb6-derivation"><summary>展开代入：本课三个普通状态怎样计算？</summary><div class="ml-math" data-tex="\begin{aligned}V_\pi(\text{前厅})&=5+0.9\times0=5\\V_\pi(\text{路口})&=0.5\times(2+0.9\times0)+0.5\times(-0.2+0.9\times5)=3.15\\V_\pi(\text{出发点})&=-0.2+0.9\times3.15=2.635\end{aligned}"></div><p>先知道终止价值0，算出前厅5，再得到路口3.15、出发点2.635。这是本例按已知后续直接代入的答案；下一节从全0猜测开始，观察同步更新怎样逐轮达到同样结果。</p></details>
 <details class="rlb6-derivation"><summary>再深入：如果同一个动作的结果也会随机呢？</summary><div class="ml-math" data-tex="V_\pi(s)=\sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma V_\pi(s')\big]"></div><p>外层按“选哪个动作”加权，内层再按“动作后发生哪个结果”加权。p(s′,r｜s,a)是环境给出的结果概率。本课动作结果确定，所以每个动作只有一个结果、概率为1，内层便简化成上一条公式。有兴趣再看，不影响主线。</p></details>`},
 {short:'一轮一轮传回来',title:'用上一轮的表，计算这一轮的新表',duration:'12分钟',html:String.raw`
 <p class="ml-lead">把三个普通状态的价值估计先都猜成0，终止状态固定为0。这里的0是初始猜测，<b>不是已经算准的价值</b>。先点“计算下一步”，看每次引用的是哪一轮的后续值。</p>
 <div class="ml-math" data-tex="V^{(k+1)}(s)=\sum_a\pi(a\mid s)\big[r(s,a)+\gamma V^{(k)}(s')\big]"></div>
 <p>上标(k)是第k轮的估计，不是乘方；π始终不变。每轮先把旧表冻结，三个状态都只读取这张旧表。三个新值算齐后，再统一发布，作为下一轮的旧表。这叫<b>同步更新</b>。</p><div id="rlb6SweepVisual"></div>
 <p><b>一轮是更新整张价值表，不是一次送书。</b>本动画没有执行配送，也没有收集新奖励；紫色箭头表示允许的行动方向，橙色虚线箭头表示本次计算所引用的价值信息，方向相反。地图上的值只在“统一发布”时变，新算出的候选值先放在旁边。</p>`},
 {short:'为什么逐渐算对',title:'第一轮不准，为什么后面能得到正确值？',duration:'8分钟',html:String.raw`
 <p class="ml-lead">第一轮把后续暂按0处理，主要反映眼前奖励；第二轮用更新过的后续评价，就多考虑后面一步。完整回报的影响因此逐层向前传。</p>
 <p>例如，第1轮路口值为0.5×2+0.5×(−0.2)=0.9。所以第2轮出发点读取旧路口0.9，而不是同轮刚算出的3.15：</p>
 <div class="ml-math" data-tex="V^{(2)}(\text{出发点})=-0.2+0.9\times V^{(1)}(\text{路口})=-0.2+0.9\times0.9=0.61"></div>
 <p>第3轮再读取第2轮路口3.15，得到2.635。若同一轮混用刚算出的新值，数值出现顺序就不同，那属于另一种更新方式；<b>不能冒充本课的同步过程</b>。</p><details class="rlb6-derivation"><summary>展开参考表：从初始0到第3轮</summary><table class="ml-table"><thead><tr><th>轮次</th><th>出发点</th><th>路口</th><th>前厅</th><th>终止</th></tr></thead><tbody><tr><th>初始猜测</th><td>0</td><td>0</td><td>0</td><td>0</td></tr><tr><th>第1轮</th><td>−0.2</td><td>0.9</td><td>5</td><td>0</td></tr><tr><th>第2轮</th><td>0.61</td><td>3.15</td><td>5</td><td>0</td></tr><tr><th>第3轮</th><td>2.635</td><td>3.15</td><td>5</td><td>0</td></tr></tbody></table><p>这是供阅读核对的参考结果；动画记录区只加入已经实际完成计算并发布的轮次。</p></details>
 <p>还可以独立展开两条完整路线，核对同一个出发点价值：</p><div class="ml-math" data-tex="\begin{aligned}G_{\text{就近}}&=-0.2+0.9\times2=1.6\\G_{\text{柜台}}&=-0.2+0.9\times(-0.2)+0.9^2\times5=3.67\\V_\pi(\text{出发点})&=0.5\times1.6+0.5\times3.67=2.635\end{aligned}"></div>
 <p>两条路线在路口各以一半概率发生，所以最后再按一半加权。它和逐轮计算得到同一答案。终止状态V=0仅表示未来没有奖励；转交时的2或5已经计在相应动作上。</p><p><b>三轮足够是本例的特点。</b>地图没有循环，最长三步结束，所以从全0出发三轮能算准。带循环或更长任务不能照搬“三轮就够”。本课只是评价固定策略；怎样改进选择，留给第7课。</p>`},
 {short:'代码与独立解释',title:'用短代码核对，再自己解释',duration:'8分钟',html:String.raw`
 <p class="ml-lead">三格24行纯Python：写出固定策略和环境→保留旧表，生成一轮新表→运行三轮，并独立核对完整路线。先直接运行，再把最后一格的3改成2，观察为什么出发点还没算准。</p><div id="rlb6PythonControls"></div><div data-rlb6-code-slot="data"></div><div data-rlb6-code-slot="sweep"></div><div data-rlb6-code-slot="compare"></div>
 <p>model每一行记录“动作概率、奖励、下一状态”。动作名称只是说明，计算需要的三项都公开在表里；终止行没有动作。old是上一轮，new是新建的候选表；本轮读取的后续值始终来自old，不能改成new。每轮函数返回后，才把整张新表赋给values。</p><p>代码从全0重新开始，不依赖前课变量或隐藏训练函数。画图和代码独立，操作动画不会暗中修改Python。运行资源随网站和便携版提供，学生电脑无需安装Python；输出来自当前代码实际执行。</p><div id="rlb6Reflection"></div><section class="ml-finish"><h3>带走讲义和你的回答</h3><p>独立完成三题并主动保存后，下载TXT交给老师。TXT只含身份、题目和已保存回答；Notebook包含完整讲义公式、实际代码输出、旧表、新表、发布记录与回看条件。菜单保留、刷新清空，请及时下载。</p><div class="course-actions"><button type="button" class="course-button primary" data-rlb6-action="download">下载本课Notebook .ipynb</button><button type="button" class="course-button secondary" data-rlb6-action="notes-download">下载学习记录 .txt</button></div></section>`}
 ],cells:[
 {id:'data',chapter:4,title:'① 写出固定策略和环境',requires:[],task:'核对路口两动作的概率都是0.5；其他普通状态只有一个会选的动作。',explain:'tuple三项依次是概率、奖励、下一状态。终止没有动作，后续价值保持0。这里的动作概率是给定策略，没有随轮次改变。',code:'gamma = 0.9\nmodel = {\n    "出发点": [(1.0, -0.2, "路口")],\n    "路口": [(0.5, 2.0, "终止"), (0.5, -0.2, "前厅")],\n    "前厅": [(1.0, 5.0, "终止")],\n    "终止": []\n}\nprint("固定策略：路口各选一半，前厅总去柜台")'},
 {id:'sweep',chapter:4,title:'② 用旧表，计算一整轮新表',requires:['data'],task:'找出old[next_state]，解释为什么不能替换成new[next_state]。',explain:'new从0的新表开始；所有普通状态都按model里的概率加权。只读old、不写old，终止行没有条目所以new终止保持0。',code:'def sweep(old):\n    new = {state: 0.0 for state in model}\n    for state, actions in model.items():\n        for probability, reward, next_state in actions:\n            new[state] += probability * (reward + gamma * old[next_state])\n    return new'},
 {id:'compare',chapter:4,title:'③ 从全0出发，并用完整路线独立核对',requires:['data','sweep'],task:'先运行3轮，再把range(3)改成range(2)。注意最后一行只在说明两条完整路线的参考答案。',explain:'每轮sweep返回后才更新values。实际迭代结果与完整路线参考分别标注；即使改为2轮，也不会把参考值伪装成已算结果。',code:'values = {state: 0.0 for state in model}\nprint("初始：", values)\nfor k in range(3):\n    values = sweep(values)\n    print("第", k+1, "轮：", {s: round(v, 6) for s, v in values.items()})\nnear_return = -0.2 + gamma * 2\ncounter_return = -0.2 + gamma * (-0.2) + gamma**2 * 5\nreference = 0.5 * near_return + 0.5 * counter_return\nprint("完整路线参考：", round(reference, 6), "实际迭代出发点：", round(values["出发点"], 6))\nprint("两种计算一致吗？", abs(values["出发点"]-reference) < 1e-10)'}
 ],reflection:{question:'第1题 · 奖励在哪里：前厅的价值为什么是5，而终止状态的价值是0？请写出前厅的贝尔曼计算，解释完成奖励算在哪一步。价值传回来是否代表提前领到了奖励？',application:'第2题 · 旧表与新表：请计算第1轮路口值，以及第2轮出发点的值。为什么第2轮出发点是0.61，不是立即得到2.635？本课的一轮与机器人一次送书有什么区别？',reason:'第3题 · 评价谁的走法：路口两动作各选一半，为什么更新时要各乘0.5，而不能直接取较大的动作价值？请用两条完整路线核对最终出发点价值，并说明为什么不能说所有任务三轮就能算准。'},reference:{gamma:.9,policy:'路口near/hall各.5，前厅counter1，固定不变',rounds:[{start:0,corner:0,hall:0,terminal:0},{start:-.2,corner:.9,hall:5,terminal:0},{start:.61,corner:3.15,hall:5,terminal:0},{start:2.635,corner:3.15,hall:5,terminal:0}],pathReturns:[1.6,3.67],initialGuess:0,main_lines:24,training:false,note:'known deterministic finite model, synchronous evaluation of a fixed policy, all states read previous-round values; candidates published together, no sampled journey or policy optimization'}
}));
