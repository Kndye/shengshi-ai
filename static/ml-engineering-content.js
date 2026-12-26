'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.MLEngineeringContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "cells": [
  {
   "id": "data",
   "chapter": 3,
   "title": "① 准备同一份训练、验证数据",
   "requires": [],
   "task": "直接运行，核对54条训练、27条验证。",
   "explain": "每个位置有x、y两个坐标。y_all是能否连接的标签：1能、0不能。这里按圆形规则制作模拟记录；模型训练时只看到训练记录，不会直接得到规则。random_state=42固定划分，可复现讲义中的参考结果。",
   "code": "import numpy as np\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.linear_model import LogisticRegression\n\nX = np.array([(x, y) for x in range(1, 10) for y in range(1, 10)])\ny_all = (np.sum((X - 5) ** 2, axis=1) <= 12).astype(int)  # 模拟标签\nX_train, X_valid, y_train, y_valid = train_test_split(\n    X, y_all, test_size=1/3, random_state=42, stratify=y_all)\nprint(\"训练 / 验证条数：\", len(X_train), len(X_valid))"
  },
  {
   "id": "features",
   "chapter": 3,
   "title": "② 把位置换成距离平方",
   "requires": [
    "data"
   ],
   "task": "运行，核对(8,9)到接入点(5,5)的距离平方为25。",
   "explain": "axis=1表示每一行分别求和；keepdims=True保留一列，方便交给模型。distance2不读连接标签，同一个函数用于训练、验证和新位置。",
   "code": "def distance2(points):\n    return np.sum((points - [5, 5]) ** 2, axis=1, keepdims=True)\n\nR_train = distance2(X_train)\nR_valid = distance2(X_valid)\nprint(\"(8,9)的距离平方：\", distance2(np.array([[8, 9]]))[0, 0])\nprint(\"训练输入形状：\", X_train.shape, \"→\", R_train.shape)"
  },
  {
   "id": "train",
   "chapter": 3,
   "title": "③ 同一种模型，比较两种输入",
   "requires": [
    "features"
   ],
   "task": "直接运行，比较同一份验证数据上的正确条数。",
   "explain": "两边都用逻辑回归、相同C=1与50%门槛。fit只使用训练记录；predict给出类别，与真实标签比较后数正确条数。C控制正则化强度，本课固定它，集中比较特征。模型不会直接获得模拟数据的半径门槛。",
   "code": "models = {}\nfor name, train_input, valid_input in [\n    (\"坐标\", X_train, X_valid), (\"距离平方\", R_train, R_valid)]:\n    model = LogisticRegression(C=1, max_iter=1000, tol=1e-10)\n    model.fit(train_input, y_train)\n    models[name] = model\n    correct = int(np.sum(model.predict(valid_input) == y_valid))\n    print(name, \"验证正确：\", correct, \"/\", len(y_valid))"
  },
  {
   "id": "predict",
   "chapter": 3,
   "title": "④ 换一个新位置，看模型怎样判断",
   "requires": [
    "train"
   ],
   "task": "先运行；把[8.2,9.2]改成[6.2,7.2]，只重跑本格，对比概率。",
   "explain": "new_point是没有参与训练或验证的小数位置。概率表示模型估计能连接的可能性，达到50%判为能连接；没有实测标签，就不判预测对错。它不会回到训练中修改参数。百分比经过四舍五入，显示100.0%也不代表绝对保证。",
   "code": "new_point = np.array([[8.2, 9.2]])   # 改成[[6.2, 7.2]]再运行\nfor name, values in [(\"坐标\", new_point), (\"距离平方\", distance2(new_point))]:\n    p = models[name].predict_proba(values)[0, 1]\n    print(name, \"能连接的模型概率：\", f\"{p:.1%}\",\n          \"；判断：\", \"能连接\" if p >= .5 else \"不能连接\")"
  }
 ],
 "chapters": [
  {
   "title": "特征工程，就是换一种描述",
   "short": "理解特征",
   "duration": "5分钟",
   "html": "<p class=\"ml-lead\">特征是交给模型的输入。特征工程，就是选择、组合或转换这些输入，让模型更容易利用其中的规律。</p><p>假设要预测校园某处能否连接无线网络。已知接入点在(5,5)，我们记录各位置的横纵坐标，以及当时能否连接。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>位置（米）</th><th>模拟连接记录</th></tr></thead><tbody><tr><td>(1,1)</td><td>不能连接（0）</td></tr><tr><td>(4,4)</td><td>能连接（1）</td></tr><tr><td>(5,5)</td><td>能连接（1）</td></tr><tr><td>(9,9)</td><td>不能连接（0）</td></tr></tbody></table></div><p>这些是模拟记录的片段。坐标告诉我们“在哪里”；如果关系主要取决于远近，把位置改写成“距接入点多远”，可能更适合模型。</p><div class=\"ml-note\">本课要理解：原始数据相同，表达方式不同，模型能学到的分界也可能不同。例子简化了真实网络；实际连接还受墙体、设备等影响。</div>"
  },
  {
   "title": "从坐标，推到距离特征",
   "short": "算出新特征",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">以位置(8,9)为例：它与接入点(5,5)横向相差3米，纵向相差4米。</p><div class=\"ml-math\" data-tex=\"\\Delta x=8-5=3,\\qquad \\Delta y=9-5=4\">\\Delta x=8-5=3,\\qquad \\Delta y=9-5=4</div><p>横向和纵向垂直。根据勾股定理，距离的平方等于两个差值的平方相加：</p><div class=\"ml-math\" data-tex=\"r^2=3^2+4^2=25,\\qquad r=\\sqrt{25}=5\\text{米}\">r^2=3^2+4^2=25,\\qquad r=\\sqrt{25}=5\\text{米}</div><p>换成任意位置(x,y)，同样得到：</p><div class=\"ml-math\" data-tex=\"\\boxed{r^2=(x-5)^2+(y-5)^2}\">\\boxed{r^2=(x-5)^2+(y-5)^2}</div><p>r表示距离，r²表示距离平方，单位米²。下面把r²作为一个新特征：原来输入[8,9]，现在输入[25]。它仍能比较远近，还省去了开平方。</p><p>这个计算只用坐标和已知接入点位置，没有读取“能否连接”的标签，也没有增加新的测量信息。它把原本藏在两列坐标里的远近关系，直接表达出来；同时舍去了方向，不适用于必须区分方向的所有任务。</p><details class=\"ml-deeper\"><summary>配图：横差、纵差与距离</summary><div id=\"mle18DistanceFigure\"></div><p class=\"mle18-caption\">Q为(8,9)，紫色直角三角形的两直角边为3米和4米，斜边为5米。配图只帮助阅读。</p></details>"
  },
  {
   "title": "同一种模型，为什么结果会变？",
   "short": "解释结果与选线索",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">固定逻辑回归、相同训练数据和验证数据，只改变输入方式。比较的重点是“为什么”，不只是哪个分数高。</p><h3>1. 逻辑回归先算分数，再转概率</h3><p>记f为判断分数，p为模型估计“能连接”的概率。概率达到50%判为能连接；边界处恰好是f=0。</p><div class=\"ml-math\" data-tex=\"p=\\frac{1}{1+e^{-f}},\\qquad p=0.5\\Longleftrightarrow f=0\">p=\\frac{1}{1+e^{-f}},\\qquad p=0.5\\Longleftrightarrow f=0</div><h3>2. 输入坐标时，分界是直线</h3><div class=\"ml-math\" data-tex=\"f=ax+cy+b\\quad\\Longrightarrow\\quad ax+cy+b=0\">f=ax+cy+b\\quad\\Longrightarrow\\quad ax+cy+b=0</div><p>a、c是横纵坐标的权重，b是偏置。这个方程表示一条直线；一条直线难以把中央能连接的区域完整围起来。</p><h3>3. 输入距离平方时，地图上的分界可以是圆</h3><p>此时只有一个输入r²，模型学习一个权重w和偏置b。把距离公式代入分数：</p><div class=\"ml-math\" data-tex=\"f=wr^2+b=w[(x-5)^2+(y-5)^2]+b\">f=wr^2+b=w[(x-5)^2+(y-5)^2]+b</div><p>在50%分界处令f=0，先移项，再除以w：</p><div class=\"ml-math\" data-tex=\"w[(x-5)^2+(y-5)^2]=-b\">w[(x-5)^2+(y-5)^2]=-b</div><div class=\"ml-math\" data-tex=\"\\boxed{(x-5)^2+(y-5)^2=-\\frac bw}\">\\boxed{(x-5)^2+(y-5)^2=-\\frac bw}</div><p>w≠0且−b/w&gt;0时，这就是以(5,5)为中心的圆，半径为√(−b/w)。距离特征轴上的一个门槛，映回原地图就形成了圆。</p><p><b>变化来自输入的表达方式。</b>两边仍是逻辑回归，但使用的特征和学到的参数不同。接入点来自已知设备位置，圆的半径门槛由训练记录学习。</p><h3>4. 用同一份验证记录检查解释</h3><p>本例固定54条训练、27条验证。两边都设C=1、50%判断门槛，使用原始数值。默认代码的参考结果如下，供阅读；你自己的运行输出在下一节。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>输入给模型的特征</th><th>训练正确</th><th>验证正确</th></tr></thead><tbody><tr><td>横纵坐标[x,y]</td><td>26/54</td><td>10/27</td></tr><tr><td>距离平方[r²]</td><td>54/54</td><td>27/27</td></tr></tbody></table></div><p>坐标方案的验证正确率为10÷27≈37.0%；距离方案为27÷27=100%。这说明距离表达适合本例的中央覆盖规律；不表示任何任务都应该改成距离，也不保证现实中总能连接。</p><details class=\"ml-deeper\"><summary>配图与代入：直线、圆和一个位置的计算</summary><div id=\"mle18BoundaryFigures\"></div><p>默认距离模型的w≈−1.688154，b≈19.317616。因此边界r²=−b/w≈11.443，半径约3.383米。</p><p>代入(8,9)的r²=25：f≈(−1.688154)×25+19.317616≈−22.886，p约为1.15×10⁻¹⁰，判断不能连接。这里只是默认参考参数的代入；不是实际测量结果。</p><p class=\"mle18-caption\">配图由默认参考参数计算；两图都显示同一份27条验证记录。绿色圆点/橙色方点是真实能/不能连接；淡绿/淡橙背景是模型判断，紫线是50%分界。这里的参考图表不会随代码编辑改变。</p></details><h3>5. 选择特征，先问两个问题</h3><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>候选线索</th><th>为什么用或不用？</th></tr></thead><tbody><tr><td>到接入点的距离平方</td><td>预测前能计算，也符合本例远近关系，可以验证它是否有用。</td></tr><tr><td>位置编号</td><td>只是记录的名字，偶然相关不代表有稳定规律；不能因为多一列就认为更好。</td></tr><tr><td>成功连接后才测得的网速</td><td>预测前拿不到，提前加入会泄露结果，不能用于这个提前判断任务。</td></tr></tbody></table></div><p><b>好线索要在预测时拿得到，而且它的作用要用相同验证数据检查。</b>验证用于比较方案；选定方案后的正式验收还应另留独立测试，本课没有独立测试。</p><details class=\"ml-deeper\"><summary>进阶：两边训练的目标为何相同？</summary><p>两边都使用逻辑回归的二元交叉熵，并加L2惩罚。以下为与代码等价的损失求和写法：</p><div class=\"ml-math\" data-tex=\"J=\\sum_{i=1}^{n}[\\log(1+e^{f_i})-y_i f_i]+\\frac{1}{2C}\\sum_j w_j^2\">J=\\sum_{i=1}^{n}[\\log(1+e^{f_i})-y_i f_i]+\\frac{1}{2C}\\sum_j w_j^2</div><p>n为训练条数，yᵢ为0/1标签，fᵢ为第i条判断分数，wⱼ为各输入权重；偏置b不加惩罚，C固定为1。输入坐标时有两个权重，输入距离时有一个；目标形式相同，具体参数分别学习。</p><p>需要从数据学习的填补、缩放等规则，只能用训练数据拟合，再用于验证与新数据。本例距离公式只用事先知道的接入点位置，不用验证标签确定中心。</p></details>"
  },
  {
   "title": "四格短Python，复现这份讲义",
   "short": "用代码核对",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">按顺序运行四格，核对讲义的参考结果，再只改一个新位置。</p><p>数据 → 距离特征 → 同模型比较 → 新位置判断。代码已写好，可直接运行和编辑；本地提供运行资源，无需安装Python。参考图表与实际代码输出分别标明。</p><div id=\"mle18PythonControls\"></div><div data-mle18-code-slot=\"data\"></div><div data-mle18-code-slot=\"features\"></div><div data-mle18-code-slot=\"train\"></div><div data-mle18-code-slot=\"predict\"></div><div id=\"mle18Reflection\"></div><section class=\"ml-finish\"><h3>学完带走记录</h3><p>完成三题并点击“保存这份说明”后，再下载学习记录TXT交给老师。TXT包含题目、选填学生信息和已保存回答；Notebook保留完整讲义、代码与实际输出。</p><p>菜单往返保留草稿，刷新重来。Notebook包含讲义、配图说明与完整推导、当前代码、真实输出和已保存的说明。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-mle18-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-mle18-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reference": {
  "xy": {
   "key": "xy",
   "keys": [
    "xy"
   ],
   "w": [
    0.0683284200592585,
    0.033662287341781755
   ],
   "b": -0.6530962651506309,
   "iterations": 3,
   "validation": {
    "correct": 10,
    "total": 27,
    "accuracy": 0.37037037037037035,
    "loss": 0.7123696223230865,
    "rows": [
     {
      "index": 36,
      "id": 56,
      "x": 5,
      "y": 1,
      "label": 0,
      "input": [
       5,
       1
      ],
      "z": -0.27779187751255663,
      "p": 0.43099520963290905,
      "prediction": 0
     },
     {
      "index": 23,
      "id": 61,
      "x": 3,
      "y": 6,
      "label": 1,
      "input": [
       3,
       6
      ],
      "z": -0.24613728092216486,
      "p": 0.4387744731446446,
      "prediction": 0
     },
     {
      "index": 35,
      "id": 19,
      "x": 4,
      "y": 9,
      "label": 0,
      "input": [
       4,
       9
      ],
      "z": -0.07682199883756108,
      "p": 0.480803940015657,
      "prediction": 0
     },
     {
      "index": 13,
      "id": 15,
      "x": 2,
      "y": 5,
      "label": 1,
      "input": [
       2,
       5
      ],
      "z": -0.34812798832320513,
      "p": 0.41383645252594964,
      "prediction": 0
     },
     {
      "index": 44,
      "id": 28,
      "x": 5,
      "y": 9,
      "label": 0,
      "input": [
       5,
       9
      ],
      "z": -0.00849357877830259,
      "p": 0.49787661807062916,
      "prediction": 0
     },
     {
      "index": 72,
      "id": 11,
      "x": 9,
      "y": 1,
      "label": 0,
      "input": [
       9,
       1
      ],
      "z": -0.004478197275522594,
      "p": 0.49888045255209246,
      "prediction": 0
     },
     {
      "index": 51,
      "id": 44,
      "x": 6,
      "y": 7,
      "label": 1,
      "input": [
       6,
       7
      ],
      "z": -0.007489733402607585,
      "p": 0.4981275754023174,
      "prediction": 0
     },
     {
      "index": 42,
      "id": 35,
      "x": 5,
      "y": 7,
      "label": 1,
      "input": [
       5,
       7
      ],
      "z": -0.07581815346186613,
      "p": 0.4810545362617989,
      "prediction": 0
     },
     {
      "index": 70,
      "id": 18,
      "x": 8,
      "y": 8,
      "label": 0,
      "input": [
       8,
       8
      ],
      "z": 0.16282939405769115,
      "p": 0.5406176454499239,
      "prediction": 1
     },
     {
      "index": 49,
      "id": 51,
      "x": 6,
      "y": 5,
      "label": 1,
      "input": [
       6,
       5
      ],
      "z": -0.0748143080861711,
      "p": 0.4813051420399586,
      "prediction": 0
     },
     {
      "index": 41,
      "id": 79,
      "x": 5,
      "y": 6,
      "label": 1,
      "input": [
       5,
       6
      ],
      "z": -0.10948044080364788,
      "p": 0.4726571951743746,
      "prediction": 0
     },
     {
      "index": 28,
      "id": 3,
      "x": 4,
      "y": 2,
      "label": 1,
      "input": [
       4,
       2
      ],
      "z": -0.3124580102300334,
      "p": 0.4225148801191253,
      "prediction": 0
     },
     {
      "index": 17,
      "id": 1,
      "x": 2,
      "y": 9,
      "label": 0,
      "input": [
       2,
       9
      ],
      "z": -0.2134788389560781,
      "p": 0.44683205656687947,
      "prediction": 0
     },
     {
      "index": 7,
      "id": 36,
      "x": 1,
      "y": 8,
      "label": 0,
      "input": [
       1,
       8
      ],
      "z": -0.3154695463571183,
      "p": 0.4217802491618143,
      "prediction": 0
     },
     {
      "index": 31,
      "id": 33,
      "x": 4,
      "y": 5,
      "label": 1,
      "input": [
       4,
       5
      ],
      "z": -0.21147114820468813,
      "p": 0.4473283566646016,
      "prediction": 0
     },
     {
      "index": 80,
      "id": 64,
      "x": 9,
      "y": 9,
      "label": 0,
      "input": [
       9,
       9
      ],
      "z": 0.26482010145873147,
      "p": 0.5658208081722207,
      "prediction": 1
     },
     {
      "index": 34,
      "id": 63,
      "x": 4,
      "y": 8,
      "label": 1,
      "input": [
       4,
       8
      ],
      "z": -0.11048428617934286,
      "p": 0.47240699122293695,
      "prediction": 0
     },
     {
      "index": 48,
      "id": 14,
      "x": 6,
      "y": 4,
      "label": 1,
      "input": [
       6,
       4
      ],
      "z": -0.10847659542795285,
      "p": 0.4729074128613583,
      "prediction": 0
     },
     {
      "index": 26,
      "id": 10,
      "x": 3,
      "y": 9,
      "label": 0,
      "input": [
       3,
       9
      ],
      "z": -0.14515041889681957,
      "p": 0.46377597221694195,
      "prediction": 0
     },
     {
      "index": 10,
      "id": 66,
      "x": 2,
      "y": 2,
      "label": 0,
      "input": [
       2,
       2
      ],
      "z": -0.4491148503485504,
      "p": 0.38957123890961726,
      "prediction": 0
     },
     {
      "index": 33,
      "id": 26,
      "x": 4,
      "y": 7,
      "label": 1,
      "input": [
       4,
       7
      ],
      "z": -0.14414657352112462,
      "p": 0.46402562539210523,
      "prediction": 0
     },
     {
      "index": 20,
      "id": 31,
      "x": 3,
      "y": 3,
      "label": 1,
      "input": [
       3,
       3
      ],
      "z": -0.34712414294751015,
      "p": 0.41407998220790726,
      "prediction": 0
     },
     {
      "index": 76,
      "id": 78,
      "x": 9,
      "y": 5,
      "label": 0,
      "input": [
       9,
       5
      ],
      "z": 0.13017095209160442,
      "p": 0.5324968641132388,
      "prediction": 1
     },
     {
      "index": 2,
      "id": 13,
      "x": 1,
      "y": 3,
      "label": 0,
      "input": [
       1,
       3
      ],
      "z": -0.4837809830660271,
      "p": 0.3813596995119538,
      "prediction": 0
     },
     {
      "index": 62,
      "id": 46,
      "x": 7,
      "y": 9,
      "label": 0,
      "input": [
       7,
       9
      ],
      "z": 0.12816326134021444,
      "p": 0.5319970291963737,
      "prediction": 1
     },
     {
      "index": 75,
      "id": 41,
      "x": 9,
      "y": 4,
      "label": 0,
      "input": [
       9,
       4
      ],
      "z": 0.09650866474982267,
      "p": 0.5241084570667155,
      "prediction": 1
     },
     {
      "index": 45,
      "id": 65,
      "x": 6,
      "y": 1,
      "label": 0,
      "input": [
       6,
       1
      ],
      "z": -0.2094634574532981,
      "p": 0.4478247617392434,
      "prediction": 0
     }
    ]
   },
   "training": {
    "correct": 26,
    "total": 54,
    "accuracy": 0.48148148148148145,
    "loss": 0.6852876196947731,
    "rows": [
     {
      "index": 66,
      "id": 32,
      "x": 8,
      "y": 4,
      "label": 1,
      "input": [
       8,
       4
      ],
      "z": 0.028180244690564127,
      "p": 0.5070445949873625,
      "prediction": 1
     },
     {
      "index": 68,
      "id": 25,
      "x": 8,
      "y": 6,
      "label": 1,
      "input": [
       8,
       6
      ],
      "z": 0.09550481937412764,
      "p": 0.5238580731369381,
      "prediction": 1
     },
     {
      "index": 65,
      "id": 76,
      "x": 8,
      "y": 3,
      "label": 0,
      "input": [
       8,
       3
      ],
      "z": -0.005482042651217628,
      "p": 0.4986294927694912,
      "prediction": 0
     },
     {
      "index": 11,
      "id": 22,
      "x": 2,
      "y": 3,
      "label": 0,
      "input": [
       2,
       3
      ],
      "z": -0.4154525630067687,
      "p": 0.3976054223027556,
      "prediction": 0
     },
     {
      "index": 24,
      "id": 17,
      "x": 3,
      "y": 7,
      "label": 1,
      "input": [
       3,
       7
      ],
      "z": -0.2124749935803831,
      "p": 0.44708019343319133,
      "prediction": 0
     },
     {
      "index": 77,
      "id": 34,
      "x": 9,
      "y": 6,
      "label": 0,
      "input": [
       9,
       6
      ],
      "z": 0.16383323943338618,
      "p": 0.5408669404710025,
      "prediction": 1
     },
     {
      "index": 73,
      "id": 48,
      "x": 9,
      "y": 2,
      "label": 0,
      "input": [
       9,
       2
      ],
      "z": 0.02918409006625916,
      "p": 0.5072955047187113,
      "prediction": 1
     },
     {
      "index": 46,
      "id": 21,
      "x": 6,
      "y": 2,
      "label": 1,
      "input": [
       6,
       2
      ],
      "z": -0.17580117011151636,
      "p": 0.45616255289102203,
      "prediction": 0
     },
     {
      "index": 55,
      "id": 30,
      "x": 7,
      "y": 2,
      "label": 0,
      "input": [
       7,
       2
      ],
      "z": -0.10747275005225787,
      "p": 0.4731576441589359,
      "prediction": 0
     },
     {
      "index": 67,
      "id": 69,
      "x": 8,
      "y": 5,
      "label": 1,
      "input": [
       8,
       5
      ],
      "z": 0.06184253203234588,
      "p": 0.5154557074608616,
      "prediction": 1
     },
     {
      "index": 32,
      "id": 70,
      "x": 4,
      "y": 6,
      "label": 1,
      "input": [
       4,
       6
      ],
      "z": -0.17780886086290637,
      "p": 0.4556645324252786,
      "prediction": 0
     },
     {
      "index": 56,
      "id": 67,
      "x": 7,
      "y": 3,
      "label": 1,
      "input": [
       7,
       3
      ],
      "z": -0.07381046271047612,
      "p": 0.4815557572244043,
      "prediction": 0
     },
     {
      "index": 38,
      "id": 49,
      "x": 5,
      "y": 3,
      "label": 1,
      "input": [
       5,
       3
      ],
      "z": -0.21046730282899315,
      "p": 0.4475765461402547,
      "prediction": 0
     },
     {
      "index": 53,
      "id": 37,
      "x": 6,
      "y": 9,
      "label": 0,
      "input": [
       6,
       9
      ],
      "z": 0.05983484128095595,
      "p": 0.5149542489760016,
      "prediction": 1
     },
     {
      "index": 50,
      "id": 7,
      "x": 6,
      "y": 6,
      "label": 1,
      "input": [
       6,
       6
      ],
      "z": -0.04115202074438934,
      "p": 0.48971344645320913,
      "prediction": 0
     },
     {
      "index": 22,
      "id": 24,
      "x": 3,
      "y": 5,
      "label": 1,
      "input": [
       3,
       5
      ],
      "z": -0.2797995682639466,
      "p": 0.43050291525596357,
      "prediction": 0
     },
     {
      "index": 69,
      "id": 62,
      "x": 8,
      "y": 7,
      "label": 0,
      "input": [
       8,
       7
      ],
      "z": 0.1291671067159094,
      "p": 0.5322469547448727,
      "prediction": 1
     },
     {
      "index": 19,
      "id": 75,
      "x": 3,
      "y": 2,
      "label": 0,
      "input": [
       3,
       2
      ],
      "z": -0.3807864302892919,
      "p": 0.4059372336542538,
      "prediction": 0
     },
     {
      "index": 40,
      "id": 42,
      "x": 5,
      "y": 5,
      "label": 1,
      "input": [
       5,
       5
      ],
      "z": -0.14314272814542964,
      "p": 0.4642752965992235,
      "prediction": 0
     },
     {
      "index": 30,
      "id": 77,
      "x": 4,
      "y": 4,
      "label": 1,
      "input": [
       4,
       4
      ],
      "z": -0.24513343554646988,
      "p": 0.4390216866820103,
      "prediction": 0
     },
     {
      "index": 3,
      "id": 50,
      "x": 1,
      "y": 4,
      "label": 0,
      "input": [
       1,
       4
      ],
      "z": -0.45011869572424534,
      "p": 0.389332545449473,
      "prediction": 0
     },
     {
      "index": 71,
      "id": 55,
      "x": 8,
      "y": 9,
      "label": 0,
      "input": [
       8,
       9
      ],
      "z": 0.19649168139947293,
      "p": 0.5489654793612578,
      "prediction": 1
     },
     {
      "index": 21,
      "id": 68,
      "x": 3,
      "y": 4,
      "label": 1,
      "input": [
       3,
       4
      ],
      "z": -0.31346185560572837,
      "p": 0.42226996487725255,
      "prediction": 0
     },
     {
      "index": 60,
      "id": 53,
      "x": 7,
      "y": 7,
      "label": 1,
      "input": [
       7,
       7
      ],
      "z": 0.0608386866566509,
      "p": 0.5152049820454249,
      "prediction": 1
     },
     {
      "index": 54,
      "id": 74,
      "x": 7,
      "y": 1,
      "label": 0,
      "input": [
       7,
       1
      ],
      "z": -0.14113503739403963,
      "p": 0.46477469261385923,
      "prediction": 0
     },
     {
      "index": 12,
      "id": 59,
      "x": 2,
      "y": 4,
      "label": 1,
      "input": [
       2,
       4
      ],
      "z": -0.3817902756649869,
      "p": 0.40569517701387064,
      "prediction": 0
     },
     {
      "index": 78,
      "id": 71,
      "x": 9,
      "y": 7,
      "label": 0,
      "input": [
       9,
       7
      ],
      "z": 0.19749552677516793,
      "p": 0.549214021629609,
      "prediction": 1
     },
     {
      "index": 9,
      "id": 29,
      "x": 2,
      "y": 1,
      "label": 0,
      "input": [
       2,
       1
      ],
      "z": -0.48277713769033215,
      "p": 0.38159655939860876,
      "prediction": 0
     },
     {
      "index": 6,
      "id": 80,
      "x": 1,
      "y": 7,
      "label": 0,
      "input": [
       1,
       7
      ],
      "z": -0.3491318336989001,
      "p": 0.4135929649684855,
      "prediction": 0
     },
     {
      "index": 59,
      "id": 16,
      "x": 7,
      "y": 6,
      "label": 1,
      "input": [
       7,
       6
      ],
      "z": 0.02717639931486915,
      "p": 0.5067936817072802,
      "prediction": 1
     },
     {
      "index": 14,
      "id": 52,
      "x": 2,
      "y": 6,
      "label": 1,
      "input": [
       2,
       6
      ],
      "z": -0.3144657009814234,
      "p": 0.4220250878533462,
      "prediction": 0
     },
     {
      "index": 61,
      "id": 9,
      "x": 7,
      "y": 8,
      "label": 0,
      "input": [
       7,
       8
      ],
      "z": 0.09450097399843266,
      "p": 0.5236076772135762,
      "prediction": 1
     },
     {
      "index": 37,
      "id": 12,
      "x": 5,
      "y": 2,
      "label": 1,
      "input": [
       5,
       2
      ],
      "z": -0.2441295901707749,
      "p": 0.4392689304864908,
      "prediction": 0
     },
     {
      "index": 43,
      "id": 72,
      "x": 5,
      "y": 8,
      "label": 1,
      "input": [
       5,
       8
      ],
      "z": -0.04215586612008437,
      "p": 0.4894625939407566,
      "prediction": 0
     },
     {
      "index": 8,
      "id": 73,
      "x": 1,
      "y": 9,
      "label": 0,
      "input": [
       1,
       9
      ],
      "z": -0.28180725901533654,
      "p": 0.43001075823815027,
      "prediction": 0
     },
     {
      "index": 4,
      "id": 6,
      "x": 1,
      "y": 5,
      "label": 0,
      "input": [
       1,
       5
      ],
      "z": -0.41645640838246356,
      "p": 0.3973650106574888,
      "prediction": 0
     },
     {
      "index": 47,
      "id": 58,
      "x": 6,
      "y": 3,
      "label": 1,
      "input": [
       6,
       3
      ],
      "z": -0.1421388827697346,
      "p": 0.46452498571443923,
      "prediction": 0
     },
     {
      "index": 74,
      "id": 4,
      "x": 9,
      "y": 3,
      "label": 0,
      "input": [
       9,
       3
      ],
      "z": 0.06284637740804092,
      "p": 0.5157064250963397,
      "prediction": 1
     },
     {
      "index": 52,
      "id": 81,
      "x": 6,
      "y": 8,
      "label": 1,
      "input": [
       6,
       8
      ],
      "z": 0.02617255393917417,
      "p": 0.5065427650048152,
      "prediction": 1
     },
     {
      "index": 1,
      "id": 57,
      "x": 1,
      "y": 2,
      "label": 0,
      "input": [
       1,
       2
      ],
      "z": -0.5174432704078089,
      "p": 0.37345027666411645,
      "prediction": 0
     },
     {
      "index": 29,
      "id": 40,
      "x": 4,
      "y": 3,
      "label": 1,
      "input": [
       4,
       3
      ],
      "z": -0.2787957228882516,
      "p": 0.430749045332962,
      "prediction": 0
     },
     {
      "index": 79,
      "id": 27,
      "x": 9,
      "y": 8,
      "label": 0,
      "input": [
       9,
       8
      ],
      "z": 0.2311578141169497,
      "p": 0.557533494639262,
      "prediction": 1
     },
     {
      "index": 5,
      "id": 43,
      "x": 1,
      "y": 6,
      "label": 0,
      "input": [
       1,
       6
      ],
      "z": -0.38279412104068183,
      "p": 0.40545316619892047,
      "prediction": 0
     },
     {
      "index": 63,
      "id": 2,
      "x": 8,
      "y": 1,
      "label": 0,
      "input": [
       8,
       1
      ],
      "z": -0.07280661733478114,
      "p": 0.48180638168938555,
      "prediction": 0
     },
     {
      "index": 18,
      "id": 38,
      "x": 3,
      "y": 1,
      "label": 0,
      "input": [
       3,
       1
      ],
      "z": -0.4144487176310736,
      "p": 0.3978458833761188,
      "prediction": 0
     },
     {
      "index": 57,
      "id": 23,
      "x": 7,
      "y": 4,
      "label": 1,
      "input": [
       7,
       4
      ],
      "z": -0.04014817536869436,
      "p": 0.48996430414637565,
      "prediction": 0
     },
     {
      "index": 16,
      "id": 45,
      "x": 2,
      "y": 8,
      "label": 0,
      "input": [
       2,
       8
      ],
      "z": -0.2471411262978599,
      "p": 0.4385272899933724,
      "prediction": 0
     },
     {
      "index": 64,
      "id": 39,
      "x": 8,
      "y": 2,
      "label": 0,
      "input": [
       8,
       2
      ],
      "z": -0.03914432999299938,
      "p": 0.4902151668940173,
      "prediction": 0
     },
     {
      "index": 58,
      "id": 60,
      "x": 7,
      "y": 5,
      "label": 1,
      "input": [
       7,
       5
      ],
      "z": -0.006485888026912606,
      "p": 0.4983785336774185,
      "prediction": 0
     },
     {
      "index": 0,
      "id": 20,
      "x": 1,
      "y": 1,
      "label": 0,
      "input": [
       1,
       1
      ],
      "z": -0.5511055577495906,
      "p": 0.3656079491990031,
      "prediction": 0
     },
     {
      "index": 27,
      "id": 47,
      "x": 4,
      "y": 1,
      "label": 0,
      "input": [
       4,
       1
      ],
      "z": -0.34612029757181517,
      "p": 0.4143235539025561,
      "prediction": 0
     },
     {
      "index": 15,
      "id": 8,
      "x": 2,
      "y": 7,
      "label": 0,
      "input": [
       2,
       7
      ],
      "z": -0.2808034136396417,
      "p": 0.430256819518765,
      "prediction": 0
     },
     {
      "index": 25,
      "id": 54,
      "x": 3,
      "y": 8,
      "label": 0,
      "input": [
       3,
       8
      ],
      "z": -0.17881270623860135,
      "p": 0.455415555375509,
      "prediction": 0
     },
     {
      "index": 39,
      "id": 5,
      "x": 5,
      "y": 4,
      "label": 1,
      "input": [
       5,
       4
      ],
      "z": -0.1768050154872114,
      "p": 0.455913531637955,
      "prediction": 0
     }
    ]
   }
  },
  "distance": {
   "key": "distance",
   "keys": [
    "distance"
   ],
   "w": [
    -1.6881539377553538
   ],
   "b": 19.317615539174557,
   "iterations": 9,
   "validation": {
    "correct": 27,
    "total": 27,
    "accuracy": 1,
    "loss": 0.00698206501536883,
    "rows": [
     {
      "index": 36,
      "id": 56,
      "x": 5,
      "y": 1,
      "label": 0,
      "input": [
       16
      ],
      "z": -7.692847464911104,
      "p": 0.0004558697439010626,
      "prediction": 0
     },
     {
      "index": 23,
      "id": 61,
      "x": 3,
      "y": 6,
      "label": 1,
      "input": [
       5
      ],
      "z": 10.876845850397789,
      "p": 0.9999811097518664,
      "prediction": 1
     },
     {
      "index": 35,
      "id": 19,
      "x": 4,
      "y": 9,
      "label": 0,
      "input": [
       17
      ],
      "z": -9.381001402666456,
      "p": 0.00008430362355427618,
      "prediction": 0
     },
     {
      "index": 13,
      "id": 15,
      "x": 2,
      "y": 5,
      "label": 1,
      "input": [
       9
      ],
      "z": 4.124230099376373,
      "p": 0.9840815522496441,
      "prediction": 1
     },
     {
      "index": 44,
      "id": 28,
      "x": 5,
      "y": 9,
      "label": 0,
      "input": [
       16
      ],
      "z": -7.692847464911104,
      "p": 0.0004558697439010626,
      "prediction": 0
     },
     {
      "index": 72,
      "id": 11,
      "x": 9,
      "y": 1,
      "label": 0,
      "input": [
       32
      ],
      "z": -34.70331046899676,
      "p": 8.482888517845298e-16,
      "prediction": 0
     },
     {
      "index": 51,
      "id": 44,
      "x": 6,
      "y": 7,
      "label": 1,
      "input": [
       5
      ],
      "z": 10.876845850397789,
      "p": 0.9999811097518664,
      "prediction": 1
     },
     {
      "index": 42,
      "id": 35,
      "x": 5,
      "y": 7,
      "label": 1,
      "input": [
       4
      ],
      "z": 12.564999788153141,
      "p": 0.9999965078860202,
      "prediction": 1
     },
     {
      "index": 70,
      "id": 18,
      "x": 8,
      "y": 8,
      "label": 0,
      "input": [
       18
      ],
      "z": -11.069155340421812,
      "p": 0.00001558547875865054,
      "prediction": 0
     },
     {
      "index": 49,
      "id": 51,
      "x": 6,
      "y": 5,
      "label": 1,
      "input": [
       1
      ],
      "z": 17.629461601419205,
      "p": 0.9999999779391573,
      "prediction": 1
     },
     {
      "index": 41,
      "id": 79,
      "x": 5,
      "y": 6,
      "label": 1,
      "input": [
       1
      ],
      "z": 17.629461601419205,
      "p": 0.9999999779391573,
      "prediction": 1
     },
     {
      "index": 28,
      "id": 3,
      "x": 4,
      "y": 2,
      "label": 1,
      "input": [
       10
      ],
      "z": 2.4360761616210205,
      "p": 0.9195372464234837,
      "prediction": 1
     },
     {
      "index": 17,
      "id": 1,
      "x": 2,
      "y": 9,
      "label": 0,
      "input": [
       25
      ],
      "z": -22.886232904709285,
      "p": 1.1498345070611151e-10,
      "prediction": 0
     },
     {
      "index": 7,
      "id": 36,
      "x": 1,
      "y": 8,
      "label": 0,
      "input": [
       25
      ],
      "z": -22.886232904709285,
      "p": 1.1498345070611151e-10,
      "prediction": 0
     },
     {
      "index": 31,
      "id": 33,
      "x": 4,
      "y": 5,
      "label": 1,
      "input": [
       1
      ],
      "z": 17.629461601419205,
      "p": 0.9999999779391573,
      "prediction": 1
     },
     {
      "index": 80,
      "id": 64,
      "x": 9,
      "y": 9,
      "label": 0,
      "input": [
       32
      ],
      "z": -34.70331046899676,
      "p": 8.482888517845298e-16,
      "prediction": 0
     },
     {
      "index": 34,
      "id": 63,
      "x": 4,
      "y": 8,
      "label": 1,
      "input": [
       10
      ],
      "z": 2.4360761616210205,
      "p": 0.9195372464234837,
      "prediction": 1
     },
     {
      "index": 48,
      "id": 14,
      "x": 6,
      "y": 4,
      "label": 1,
      "input": [
       2
      ],
      "z": 15.94130766366385,
      "p": 0.9999998806622088,
      "prediction": 1
     },
     {
      "index": 26,
      "id": 10,
      "x": 3,
      "y": 9,
      "label": 0,
      "input": [
       20
      ],
      "z": -14.445463215932516,
      "p": 5.3261673190097e-7,
      "prediction": 0
     },
     {
      "index": 10,
      "id": 66,
      "x": 2,
      "y": 2,
      "label": 0,
      "input": [
       18
      ],
      "z": -11.069155340421812,
      "p": 0.00001558547875865054,
      "prediction": 0
     },
     {
      "index": 33,
      "id": 26,
      "x": 4,
      "y": 7,
      "label": 1,
      "input": [
       5
      ],
      "z": 10.876845850397789,
      "p": 0.9999811097518664,
      "prediction": 1
     },
     {
      "index": 20,
      "id": 31,
      "x": 3,
      "y": 3,
      "label": 1,
      "input": [
       8
      ],
      "z": 5.812384037131727,
      "p": 0.9970186225916845,
      "prediction": 1
     },
     {
      "index": 76,
      "id": 78,
      "x": 9,
      "y": 5,
      "label": 0,
      "input": [
       16
      ],
      "z": -7.692847464911104,
      "p": 0.0004558697439010626,
      "prediction": 0
     },
     {
      "index": 2,
      "id": 13,
      "x": 1,
      "y": 3,
      "label": 0,
      "input": [
       20
      ],
      "z": -14.445463215932516,
      "p": 5.3261673190097e-7,
      "prediction": 0
     },
     {
      "index": 62,
      "id": 46,
      "x": 7,
      "y": 9,
      "label": 0,
      "input": [
       20
      ],
      "z": -14.445463215932516,
      "p": 5.3261673190097e-7,
      "prediction": 0
     },
     {
      "index": 75,
      "id": 41,
      "x": 9,
      "y": 4,
      "label": 0,
      "input": [
       17
      ],
      "z": -9.381001402666456,
      "p": 0.00008430362355427618,
      "prediction": 0
     },
     {
      "index": 45,
      "id": 65,
      "x": 6,
      "y": 1,
      "label": 0,
      "input": [
       17
      ],
      "z": -9.381001402666456,
      "p": 0.00008430362355427618,
      "prediction": 0
     }
    ]
   },
   "training": {
    "correct": 54,
    "total": 54,
    "accuracy": 1,
    "loss": 0.02072379642132852,
    "rows": [
     {
      "index": 66,
      "id": 32,
      "x": 8,
      "y": 4,
      "label": 1,
      "input": [
       10
      ],
      "z": 2.4360761616210205,
      "p": 0.9195372464234837,
      "prediction": 1
     },
     {
      "index": 68,
      "id": 25,
      "x": 8,
      "y": 6,
      "label": 1,
      "input": [
       10
      ],
      "z": 2.4360761616210205,
      "p": 0.9195372464234837,
      "prediction": 1
     },
     {
      "index": 65,
      "id": 76,
      "x": 8,
      "y": 3,
      "label": 0,
      "input": [
       13
      ],
      "z": -2.6283856516450435,
      "p": 0.06733376075961944,
      "prediction": 0
     },
     {
      "index": 11,
      "id": 22,
      "x": 2,
      "y": 3,
      "label": 0,
      "input": [
       13
      ],
      "z": -2.6283856516450435,
      "p": 0.06733376075961944,
      "prediction": 0
     },
     {
      "index": 24,
      "id": 17,
      "x": 3,
      "y": 7,
      "label": 1,
      "input": [
       8
      ],
      "z": 5.812384037131727,
      "p": 0.9970186225916845,
      "prediction": 1
     },
     {
      "index": 77,
      "id": 34,
      "x": 9,
      "y": 6,
      "label": 0,
      "input": [
       17
      ],
      "z": -9.381001402666456,
      "p": 0.00008430362355427618,
      "prediction": 0
     },
     {
      "index": 73,
      "id": 48,
      "x": 9,
      "y": 2,
      "label": 0,
      "input": [
       25
      ],
      "z": -22.886232904709285,
      "p": 1.1498345070611151e-10,
      "prediction": 0
     },
     {
      "index": 46,
      "id": 21,
      "x": 6,
      "y": 2,
      "label": 1,
      "input": [
       10
      ],
      "z": 2.4360761616210205,
      "p": 0.9195372464234837,
      "prediction": 1
     },
     {
      "index": 55,
      "id": 30,
      "x": 7,
      "y": 2,
      "label": 0,
      "input": [
       13
      ],
      "z": -2.6283856516450435,
      "p": 0.06733376075961944,
      "prediction": 0
     },
     {
      "index": 67,
      "id": 69,
      "x": 8,
      "y": 5,
      "label": 1,
      "input": [
       9
      ],
      "z": 4.124230099376373,
      "p": 0.9840815522496441,
      "prediction": 1
     },
     {
      "index": 32,
      "id": 70,
      "x": 4,
      "y": 6,
      "label": 1,
      "input": [
       2
      ],
      "z": 15.94130766366385,
      "p": 0.9999998806622088,
      "prediction": 1
     },
     {
      "index": 56,
      "id": 67,
      "x": 7,
      "y": 3,
      "label": 1,
      "input": [
       8
      ],
      "z": 5.812384037131727,
      "p": 0.9970186225916845,
      "prediction": 1
     },
     {
      "index": 38,
      "id": 49,
      "x": 5,
      "y": 3,
      "label": 1,
      "input": [
       4
      ],
      "z": 12.564999788153141,
      "p": 0.9999965078860202,
      "prediction": 1
     },
     {
      "index": 53,
      "id": 37,
      "x": 6,
      "y": 9,
      "label": 0,
      "input": [
       17
      ],
      "z": -9.381001402666456,
      "p": 0.00008430362355427618,
      "prediction": 0
     },
     {
      "index": 50,
      "id": 7,
      "x": 6,
      "y": 6,
      "label": 1,
      "input": [
       2
      ],
      "z": 15.94130766366385,
      "p": 0.9999998806622088,
      "prediction": 1
     },
     {
      "index": 22,
      "id": 24,
      "x": 3,
      "y": 5,
      "label": 1,
      "input": [
       4
      ],
      "z": 12.564999788153141,
      "p": 0.9999965078860202,
      "prediction": 1
     },
     {
      "index": 69,
      "id": 62,
      "x": 8,
      "y": 7,
      "label": 0,
      "input": [
       13
      ],
      "z": -2.6283856516450435,
      "p": 0.06733376075961944,
      "prediction": 0
     },
     {
      "index": 19,
      "id": 75,
      "x": 3,
      "y": 2,
      "label": 0,
      "input": [
       13
      ],
      "z": -2.6283856516450435,
      "p": 0.06733376075961944,
      "prediction": 0
     },
     {
      "index": 40,
      "id": 42,
      "x": 5,
      "y": 5,
      "label": 1,
      "input": [
       0
      ],
      "z": 19.317615539174557,
      "p": 0.999999995921822,
      "prediction": 1
     },
     {
      "index": 30,
      "id": 77,
      "x": 4,
      "y": 4,
      "label": 1,
      "input": [
       2
      ],
      "z": 15.94130766366385,
      "p": 0.9999998806622088,
      "prediction": 1
     },
     {
      "index": 3,
      "id": 50,
      "x": 1,
      "y": 4,
      "label": 0,
      "input": [
       17
      ],
      "z": -9.381001402666456,
      "p": 0.00008430362355427618,
      "prediction": 0
     },
     {
      "index": 71,
      "id": 55,
      "x": 8,
      "y": 9,
      "label": 0,
      "input": [
       25
      ],
      "z": -22.886232904709285,
      "p": 1.1498345070611151e-10,
      "prediction": 0
     },
     {
      "index": 21,
      "id": 68,
      "x": 3,
      "y": 4,
      "label": 1,
      "input": [
       5
      ],
      "z": 10.876845850397789,
      "p": 0.9999811097518664,
      "prediction": 1
     },
     {
      "index": 60,
      "id": 53,
      "x": 7,
      "y": 7,
      "label": 1,
      "input": [
       8
      ],
      "z": 5.812384037131727,
      "p": 0.9970186225916845,
      "prediction": 1
     },
     {
      "index": 54,
      "id": 74,
      "x": 7,
      "y": 1,
      "label": 0,
      "input": [
       20
      ],
      "z": -14.445463215932516,
      "p": 5.3261673190097e-7,
      "prediction": 0
     },
     {
      "index": 12,
      "id": 59,
      "x": 2,
      "y": 4,
      "label": 1,
      "input": [
       10
      ],
      "z": 2.4360761616210205,
      "p": 0.9195372464234837,
      "prediction": 1
     },
     {
      "index": 78,
      "id": 71,
      "x": 9,
      "y": 7,
      "label": 0,
      "input": [
       20
      ],
      "z": -14.445463215932516,
      "p": 5.3261673190097e-7,
      "prediction": 0
     },
     {
      "index": 9,
      "id": 29,
      "x": 2,
      "y": 1,
      "label": 0,
      "input": [
       25
      ],
      "z": -22.886232904709285,
      "p": 1.1498345070611151e-10,
      "prediction": 0
     },
     {
      "index": 6,
      "id": 80,
      "x": 1,
      "y": 7,
      "label": 0,
      "input": [
       20
      ],
      "z": -14.445463215932516,
      "p": 5.3261673190097e-7,
      "prediction": 0
     },
     {
      "index": 59,
      "id": 16,
      "x": 7,
      "y": 6,
      "label": 1,
      "input": [
       5
      ],
      "z": 10.876845850397789,
      "p": 0.9999811097518664,
      "prediction": 1
     },
     {
      "index": 14,
      "id": 52,
      "x": 2,
      "y": 6,
      "label": 1,
      "input": [
       10
      ],
      "z": 2.4360761616210205,
      "p": 0.9195372464234837,
      "prediction": 1
     },
     {
      "index": 61,
      "id": 9,
      "x": 7,
      "y": 8,
      "label": 0,
      "input": [
       13
      ],
      "z": -2.6283856516450435,
      "p": 0.06733376075961944,
      "prediction": 0
     },
     {
      "index": 37,
      "id": 12,
      "x": 5,
      "y": 2,
      "label": 1,
      "input": [
       9
      ],
      "z": 4.124230099376373,
      "p": 0.9840815522496441,
      "prediction": 1
     },
     {
      "index": 43,
      "id": 72,
      "x": 5,
      "y": 8,
      "label": 1,
      "input": [
       9
      ],
      "z": 4.124230099376373,
      "p": 0.9840815522496441,
      "prediction": 1
     },
     {
      "index": 8,
      "id": 73,
      "x": 1,
      "y": 9,
      "label": 0,
      "input": [
       32
      ],
      "z": -34.70331046899676,
      "p": 8.482888517845298e-16,
      "prediction": 0
     },
     {
      "index": 4,
      "id": 6,
      "x": 1,
      "y": 5,
      "label": 0,
      "input": [
       16
      ],
      "z": -7.692847464911104,
      "p": 0.0004558697439010626,
      "prediction": 0
     },
     {
      "index": 47,
      "id": 58,
      "x": 6,
      "y": 3,
      "label": 1,
      "input": [
       5
      ],
      "z": 10.876845850397789,
      "p": 0.9999811097518664,
      "prediction": 1
     },
     {
      "index": 74,
      "id": 4,
      "x": 9,
      "y": 3,
      "label": 0,
      "input": [
       20
      ],
      "z": -14.445463215932516,
      "p": 5.3261673190097e-7,
      "prediction": 0
     },
     {
      "index": 52,
      "id": 81,
      "x": 6,
      "y": 8,
      "label": 1,
      "input": [
       10
      ],
      "z": 2.4360761616210205,
      "p": 0.9195372464234837,
      "prediction": 1
     },
     {
      "index": 1,
      "id": 57,
      "x": 1,
      "y": 2,
      "label": 0,
      "input": [
       25
      ],
      "z": -22.886232904709285,
      "p": 1.1498345070611151e-10,
      "prediction": 0
     },
     {
      "index": 29,
      "id": 40,
      "x": 4,
      "y": 3,
      "label": 1,
      "input": [
       5
      ],
      "z": 10.876845850397789,
      "p": 0.9999811097518664,
      "prediction": 1
     },
     {
      "index": 79,
      "id": 27,
      "x": 9,
      "y": 8,
      "label": 0,
      "input": [
       25
      ],
      "z": -22.886232904709285,
      "p": 1.1498345070611151e-10,
      "prediction": 0
     },
     {
      "index": 5,
      "id": 43,
      "x": 1,
      "y": 6,
      "label": 0,
      "input": [
       17
      ],
      "z": -9.381001402666456,
      "p": 0.00008430362355427618,
      "prediction": 0
     },
     {
      "index": 63,
      "id": 2,
      "x": 8,
      "y": 1,
      "label": 0,
      "input": [
       25
      ],
      "z": -22.886232904709285,
      "p": 1.1498345070611151e-10,
      "prediction": 0
     },
     {
      "index": 18,
      "id": 38,
      "x": 3,
      "y": 1,
      "label": 0,
      "input": [
       20
      ],
      "z": -14.445463215932516,
      "p": 5.3261673190097e-7,
      "prediction": 0
     },
     {
      "index": 57,
      "id": 23,
      "x": 7,
      "y": 4,
      "label": 1,
      "input": [
       5
      ],
      "z": 10.876845850397789,
      "p": 0.9999811097518664,
      "prediction": 1
     },
     {
      "index": 16,
      "id": 45,
      "x": 2,
      "y": 8,
      "label": 0,
      "input": [
       18
      ],
      "z": -11.069155340421812,
      "p": 0.00001558547875865054,
      "prediction": 0
     },
     {
      "index": 64,
      "id": 39,
      "x": 8,
      "y": 2,
      "label": 0,
      "input": [
       18
      ],
      "z": -11.069155340421812,
      "p": 0.00001558547875865054,
      "prediction": 0
     },
     {
      "index": 58,
      "id": 60,
      "x": 7,
      "y": 5,
      "label": 1,
      "input": [
       4
      ],
      "z": 12.564999788153141,
      "p": 0.9999965078860202,
      "prediction": 1
     },
     {
      "index": 0,
      "id": 20,
      "x": 1,
      "y": 1,
      "label": 0,
      "input": [
       32
      ],
      "z": -34.70331046899676,
      "p": 8.482888517845298e-16,
      "prediction": 0
     },
     {
      "index": 27,
      "id": 47,
      "x": 4,
      "y": 1,
      "label": 0,
      "input": [
       17
      ],
      "z": -9.381001402666456,
      "p": 0.00008430362355427618,
      "prediction": 0
     },
     {
      "index": 15,
      "id": 8,
      "x": 2,
      "y": 7,
      "label": 0,
      "input": [
       13
      ],
      "z": -2.6283856516450435,
      "p": 0.06733376075961944,
      "prediction": 0
     },
     {
      "index": 25,
      "id": 54,
      "x": 3,
      "y": 8,
      "label": 0,
      "input": [
       13
      ],
      "z": -2.6283856516450435,
      "p": 0.06733376075961944,
      "prediction": 0
     },
     {
      "index": 39,
      "id": 5,
      "x": 5,
      "y": 4,
      "label": 1,
      "input": [
       1
      ],
      "z": 17.629461601419205,
      "p": 0.9999999779391573,
      "prediction": 1
     }
    ]
   }
  }
 },
 "reflection": {
  "question": "第1题 · 换描述用了什么信息：接入点在(5,5)，位置为(8,9)。请从横纵差算出r²和距离r，写出模型输入怎样从[x,y]变成[r²]，并注明单位。这个新特征是否读取连接标签、增加了测量信息？它保留了什么关系，又舍去了什么？",
  "application": "第2题 · 同样逻辑回归，为什么一边能画圆：输入[x,y]时分数为ax+cy+b；输入[r²]时分数为wr²+b。请在概率为50%处令分数为0，推导第二种输入在原地图上的分界方程。若w=−2、b=18，圆心和半径是多少，(8,9)会判为能连接吗？请说明两边的模型类型与特征各有什么变化。",
  "reason": "第3题 · 怎样选线索才公平：同一54条训练、27条验证，坐标方案验证正确10/27，距离方案27/27。请解释这能支持什么结论、不能保证什么。若还想加入“位置编号”或“成功连接后才测得的网速”，你会怎样判断？正式验收应使用什么数据，为什么不能把验证全对当作最终保证？"
 },
 "number": 18,
 "title": "特征工程：换一种描述，模型会怎样？"
}));
