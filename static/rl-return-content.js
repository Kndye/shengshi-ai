'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.RLReturnContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 number:3,title:'眼前奖励，还是长远收益？',series:'强化学习与智能决策',
 chapters:[
 {short:'一步奖励与回报',title:'现在拿2分，还是三步后拿5分？',duration:'7分钟',html:String.raw`
 <p class="ml-lead">配送机器人只能接一份订单。近处一步送达，得2分；远处前两步各花0.2分，第三步送达得5分。第一步远处得负分，就一定不值得选吗？</p>
 <table class="ml-table"><thead><tr><th>订单</th><th>第1步奖励r₁</th><th>第2步奖励r₂</th><th>第3步奖励r₃</th><th>何时结束</th></tr></thead><tbody><tr><th>近处</th><td>＋2</td><td>已结束，无后续动作</td><td>已结束，无后续动作</td><td>第1步送达</td></tr><tr><th>远处</th><td>−0.2</td><td>−0.2</td><td>＋5</td><td>第3步送达</td></tr></tbody></table>
 <p>每一步代表相同的决策时间间隔。送达时只领送达奖励，不再叠加移动扣分。两份订单完成后都结束；本课不考虑接下一单。</p><div id="rlr3DeliveryVisual"></div>
 <p><b>奖励是一次反馈，回报是从某一时刻往后，把奖励按规则合起来。</b>已经累计的奖励只记录实际走过的部分；完整回报还要考虑尚未发生的后续。本例路线与奖励事先给定，可以提前算回报；真实任务中后续常不确定，需要学习估计。</p><div class="ml-math" data-tex="\text{远处不折扣总和}=-0.2-0.2+5=4.6\quad (>2)"></div>`},
 {short:'未来怎样折扣',title:'未来的5分，今天怎样看待？',duration:'9分钟',html:String.raw`
 <p class="ml-lead">用折扣系数γ（读“伽马”）表示对后面奖励的重视程度。它在0到1之间：隔得越远，乘的γ越多。</p>
 <table class="ml-table"><thead><tr><th>从出发时看</th><th>权重</th><th>远处订单的贡献</th></tr></thead><tbody><tr><th>第1步奖励r₁</th><td>1</td><td>−0.2×1</td></tr><tr><th>第2步奖励r₂</th><td>γ</td><td>−0.2×γ</td></tr><tr><th>第3步奖励r₃</th><td>γ²</td><td>5×γ²</td></tr></tbody></table>
 <div class="ml-math" data-tex="G_0=r_1+\gamma r_2+\gamma^2r_3=-0.2-0.2\gamma+5\gamma^2"></div>
 <p>G₀表示从出发时刻t=0往后看的折扣回报。<b>第一个奖励不打折</b>，因为r₁就是紧接着这次动作收到的反馈；r₂比它再晚一步，所以乘γ，r₃再晚一步，所以乘γ²。</p>
 <div class="ml-math" data-tex="\gamma=0.5:\quad G_0=-0.2+0.5\times(-0.2)+0.5^2\times5=0.95"></div>
 <p>机器人实际仍收到−0.2、−0.2、5，总和仍是4.6。0.95是按γ=0.5评价的回报，<b>不是把送达奖金改成了1.25分</b>。γ也不是准确率或“领奖概率”。近处紧接着一步得2分就结束，所以其回报始终是2。</p>
 <details class="rlr3-derivation"><summary>展开：更多步时怎样写？γ=0和1又怎样理解？</summary><div class="ml-math" data-tex="G_t=\sum_{k=0}^{T-t-1}\gamma^k r_{t+k+1}"></div><p>T是本回合结束时刻。k从0开始，γ⁰约定为1；γ=0时只看接下来一步奖励。γ=1时每项权重都是1，直接相加。本课回合只有有限步，因此γ=1可以使用；对无限持续的任务，还需要讨论回报是否收敛。</p><p>折扣会让较远的反馈对当前决策影响更小，也常用于让持续任务的总和便于处理。它表达评价方式，不能简单认定“越大越聪明”。</p></details>`},
 {short:'调γ看取舍',title:'同一份奖励，为什么会选不同订单？',duration:'9分钟',html:String.raw`
 <p class="ml-lead">拖动γ，观察原始奖励、权重和贡献。先看最后的5分被乘了多少，再比较两份订单的回报。</p><div id="rlr3DiscountVisual"></div>
 <details class="rlr3-derivation"><summary>展开四组参考数值，自己核对</summary><table class="ml-table"><thead><tr><th>γ</th><th>近处回报</th><th>远处回报</th><th>回报较高</th></tr></thead><tbody><tr><td>0</td><td>2</td><td>−0.2</td><td>近处</td></tr><tr><td>0.5</td><td>2</td><td>0.95</td><td>近处</td></tr><tr><td>0.9</td><td>2</td><td>3.67</td><td>远处</td></tr><tr><td>1</td><td>2</td><td>4.6</td><td>远处</td></tr></tbody></table></details>
 <p>第二步的负奖励也乘γ，不只正奖励才折扣。本例γ增大时，较晚的5分影响增大，选择可能改变；若以后是大损失，重视长远也可能让你避开那条路线。<b>选γ要看任务目标，不是追求数值大。</b></p>`},
 {short:'从后往前算',title:'走过一步后，剩下的回报怎么算？',duration:'12分钟',html:String.raw`
 <p class="ml-lead">从终点往回算，每次只要知道“下一步奖励”和“下一状态的剩余回报”。先读推导，再点击逐步倒推，看同一笔回报如何传回出发点。</p>
 <div class="ml-math" data-tex="\begin{aligned}G_t&=r_{t+1}+\gamma r_{t+2}+\gamma^2 r_{t+3}+\cdots\\&=r_{t+1}+\gamma\big(r_{t+2}+\gamma r_{t+3}+\cdots\big)\\&=r_{t+1}+\gamma G_{t+1}\end{aligned}"></div>
 <p>把第一项单独留下，其余各项都有一个γ，把它提出来。括号里的奖励从下一状态重新算起，正好是Gₜ₊₁。这就是“眼前一次反馈＋打折后的后续回报”。</p><div id="rlr3ReverseVisual"></div>
 <p>以γ=0.9为例，走完第一步后，剩下两步的回报为G₁=−0.2+0.9×5=4.3；站在出发点看，还得包含第一步成本，并把这份后续回报乘0.9，所以G₀=−0.2+0.9×4.3=3.67。</p>
 <p><b>换到新的时刻，权重也从1重新开始。</b>G₁不包含已经付出的第一步−0.2。终止时G₃=0，因为后面没有奖励；送达前G₂=5，因为接下来就能拿到5分。两者不要混淆。本课是对一条已知奖励序列算回报，还没有训练价值函数或学习策略。</p>`},
 {short:'代码与独立解释',title:'用短代码核对，再自己解释',duration:'8分钟',html:String.raw`
 <p class="ml-lead">三格24行纯Python：准备奖励并定义求和函数→比较不同γ→从后往前算，核对两种算法相同。先直接运行，再试着只改gamma。</p><div id="rlr3PythonControls"></div><div data-rlr3-code-slot="data"></div><div data-rlr3-code-slot="compare"></div><div data-rlr3-code-slot="reverse"></div>
 <p>enumerate把奖励依次编号为0、1、2；gamma ** k就是γᵏ。第三格G有4项，G[3]留作终止回报0，range从2倒数到0。isclose允许小数运算的微小误差。图中滑块与可编辑代码相互独立，改滑块不会暗中修改代码；代码结果由当前代码实际运行产生。</p><p>资源随网站和便携版提供，学生电脑无需安装Python。这里只计算已知序列，不调用隐藏训练函数。</p><div id="rlr3Reflection"></div><section class="ml-finish"><h3>带走讲义和你的回答</h3><p>三题独立回答，主动保存后下载TXT交给老师。TXT只含身份、题目和已保存回答；Notebook保存完整讲义公式、当前代码与实际输出、参数和演示记录。菜单切换保留，刷新清空，请及时下载。</p><div class="course-actions"><button type="button" class="course-button primary" data-rlr3-action="download">下载本课Notebook .ipynb</button><button type="button" class="course-button secondary" data-rlr3-action="notes-download">下载学习记录 .txt</button></div></section>`}
 ],cells:[
 {id:'data',chapter:4,title:'① 准备奖励，定义直接求和',requires:[],task:'找出三笔奖励与指数0、1、2的对应关系。',explain:'先检查γ范围，再把每笔奖励乘相应权重，最后相加。没有用本课以外的变量。',code:'near = [2.0]\nfar = [-0.2, -0.2, 5.0]\ndef discounted(rewards, gamma):\n    if not 0 <= gamma <= 1:\n        raise ValueError("gamma须在0到1之间")\n    return sum(reward * gamma ** k for k, reward in enumerate(rewards))\nprint("原始奖励：", far, "未折扣总和：", sum(far))\nprint("近处一步送达，奖励：", near)'},
 {id:'compare',chapter:4,title:'② 比较四种折扣系数',requires:['data'],task:'运行看表格：哪两组偏向近处，哪两组偏向远处？',explain:'round只让显示的小数更整齐；没有修改原始奖励。两项相等时明确写相同。',code:'for gamma in [0, 0.5, 0.9, 1]:\n    a, b = discounted(near, gamma), discounted(far, gamma)\n    choice = "相同" if abs(a-b)<1e-10 else "近处" if a>b else "远处"\n    print("gamma=", gamma, "近处：", round(a, 4), "远处：", round(b, 4), "较高：", choice)'},
 {id:'reverse',chapter:4,title:'③ 从终点倒推，核对直接求和',requires:['data'],task:'把gamma=0.9改成0.5，只运行本格，核对G₀与前一格的表格。',explain:'先放4个0；倒着算G[2]、G[1]、G[0]。最后assert检查倒推与直接相加一致，若不一致会报错。',code:'from math import isclose\ngamma = 0.9\nG = [0.0] * (len(far) + 1)\nprint("终止时 G3=", G[-1])\nfor t in range(len(far)-1, -1, -1):\n    G[t] = far[t] + gamma * G[t+1]\n    print("G", t, "=", far[t], "+", gamma, "×", round(G[t+1], 4), "=", round(G[t], 4))\nassert isclose(G[0], discounted(far, gamma), abs_tol=1e-10)\nprint("两种算法一致，G0=", round(G[0], 4))\nprint("第一步之后的剩余回报 G1=", round(G[1], 4))\nprint("实际奖励未变：", far, "总和：", sum(far))\nprint("没有后续奖励，终止回报始终为0")'}
 ],reflection:{question:'第1题 · 第一步就扣分，值得继续吗？远处订单第一步奖励是−0.2，为什么不能只凭这一步就断定它比近处差？请区分本步奖励、已累计奖励与完整回报。',application:'第2题 · 同一奖励，两种评价：请分别用γ=0.5和γ=0.9计算远处的出发回报，与近处的2分比较，写出过程。调整γ后，环境实际发出的三笔奖励改变了吗？',reason:'第3题 · 从哪一刻往后看：γ=0.9时，第一步之后的剩余回报为什么是4.3，而出发回报是3.67？请用G₀=r₁+γG₁解释。终止时G₃=0，为什么送达前G₂却是5？'},reference:{near:[2],far:[-.2,-.2,5],rawFar:4.6,gammas:[0,.5,.9,1],returns:[-.2,.95,3.67,4.6],defaultGamma:.9,terminalReturn:0,main_lines:24,training:false,note:'已知有限序列，γ改变评价而非实际奖励；即时奖励、已累计奖励、剩余回报分别记录，直接求和与倒推一致'}
}));
