'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.MLMultiContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 准备两份数据",
   "requires": [],
   "task": "直接运行。两份案例分别有自己的训练和验证数据，不混在一起。",
   "explain": "np.array把记录变成数字表。multi每行是[页数,图片数,秒数]；curve每行是[页数,秒数]。valid结尾的变量留作验证。导入的三个工具分别负责拟合、构造平方列和计算MSE。",
   "code": "import numpy as np\nfrom sklearn.linear_model import LinearRegression\nfrom sklearn.preprocessing import PolynomialFeatures\nfrom sklearn.metrics import mean_squared_error\nmulti = np.array([[2,0,5.4],[2,2,10.8],[2,4,17.1],[4,0,8.7],\n                  [4,2,15.2],[4,4,20.6],[6,0,13.1],[6,2,18.9],\n                  [6,4,25.3],[8,0,16.8],[8,2,23.4],[8,4,28.7]])\nmulti_valid = np.array([[3,1,10.1],[5,3,20.2],[7,0,15.3],[9,2,24.8]])\ncurve = np.array([[1,3.2],[2,5.1],[3,10],[4,14.1],[5,21.2],[6,27.6],[7,37.3],[8,45.8]])\ncurve_valid = np.array([[1.5,4.3],[3.5,11.5],[5.5,24.35],[7.5,41.25]])\nprint(\"多元训练/验证条数：\", len(multi), len(multi_valid))\nprint(\"曲线训练/验证条数：\", len(curve), len(curve_valid))"
  },
  {
   "id": "multi",
   "chapter": 4,
   "title": "② 用页数和图片数一起预测",
   "requires": [
    "data"
   ],
   "task": "运行后核对w₁、w₂、b，以及打印4页、含2张图的预测。",
   "explain": "冒号表示所有行；:2取前两列作输入X，2取第3列作真实值y（Python从0编号）。fit只看训练表；coef_是两个系数，intercept_是截距。predict只做预测，最后一行拿预测与验证真实值算MSE。",
   "code": "X, y = multi[:, :2], multi[:, 2]\nmulti_model = LinearRegression().fit(X, y)\nprint(\"w1、w2：\", multi_model.coef_, \"b：\", multi_model.intercept_)\nprint(\"4页、2张图预测秒数：\", multi_model.predict([[4, 2]]))\nprint(\"训练MSE：\", mean_squared_error(y, multi_model.predict(X)))\nprint(\"验证MSE：\", mean_squared_error(multi_valid[:, 2], multi_model.predict(multi_valid[:, :2])))"
  },
  {
   "id": "curve",
   "chapter": 4,
   "title": "③ 增加平方列，训练曲线",
   "requires": [
    "data"
   ],
   "task": "先保持degree=2，观察4变成哪两列，再核对两个系数与截距。",
   "explain": "degree=2表示最高用到x²；include_bias=False表示不额外生成全1列，截距由LinearRegression负责。fit_transform构造训练特征，transform给新数据做相同变换。训练出来的系数与第03节手算示例的1、0.6、1不同。",
   "code": "degree = 2\npoly = PolynomialFeatures(degree=degree, include_bias=False)\nX_curve = poly.fit_transform(curve[:, :1])\ncurve_model = LinearRegression().fit(X_curve, curve[:, 1])\nprint(\"4页变成的特征：\", poly.transform([[4]]))\nprint(\"各项系数：\", curve_model.coef_, \"截距：\", curve_model.intercept_)\nprint(\"4页预测秒数：\", curve_model.predict(poly.transform([[4]])))"
  },
  {
   "id": "compare",
   "chapter": 4,
   "title": "④ 同一份曲线数据，比较三个次数",
   "requires": [
    "data"
   ],
   "task": "比较每行的训练MSE和验证MSE。三个次数始终使用同一批8条训练和4条验证。",
   "explain": "for让次数依次取1、2、3；每次重新构造特征、只用训练表拟合，再计算两种MSE。round(...,6)只是把输出保留6位小数。这里变量名与③不同，单独运行不会改动③的模型。",
   "code": "for d in [1, 2, 3]:\n    features = PolynomialFeatures(degree=d, include_bias=False)\n    train_X = features.fit_transform(curve[:, :1])\n    model = LinearRegression().fit(train_X, curve[:, 1])\n    train_mse = mean_squared_error(curve[:, 1], model.predict(train_X))\n    valid_mse = mean_squared_error(curve_valid[:, 1], model.predict(features.transform(curve_valid[:, :1])))\n    print(d, \"次：训练MSE\", round(train_mse, 6), \"验证MSE\", round(valid_mse, 6))"
  }
 ],
 "chapters": [
  {
   "title": "一条直线不够用，究竟缺了什么？",
   "short": "先分清两个问题",
   "duration": "6分钟",
   "html": "<p class=\"ml-lead\">上一课学会了调参数。这一课再问：如果模型用的线索不够，参数调得再好，有没有用？</p><h3>问题一：页数相同，耗时却不同</h3><p>看这三条模拟打印记录。都是4页，图片越多，耗时总体越长：</p><div class=\"ml-table-wrap\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">页数</th><th scope=\"col\">图片数</th><th scope=\"col\">真实耗时（秒）</th></tr></thead><tbody><tr><td>4</td><td>0</td><td>8.7</td></tr><tr><td>4</td><td>2</td><td>15.2</td></tr><tr><td>4</td><td>4</td><td>20.6</td></tr></tbody></table></div><p>如果只用ŷ=wx+b，输入都是x=4，模型只能给出同一个预测，无法区分这三条记录。因此把<b>图片数也作为输入</b>，叫多元回归。“多元”说的是多个输入线索，这里仍只预测一个结果：耗时。</p><h3>问题二：线索只有页数，但变化越来越快</h3><div class=\"ml-table-wrap\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">页数x</th><th scope=\"col\">真实耗时y（秒）</th></tr></thead><tbody><tr><td>2</td><td>5.1</td></tr><tr><td>4</td><td>14.1</td></tr><tr><td>6</td><td>27.6</td></tr><tr><td>8</td><td>45.8</td></tr></tbody></table></div><p>另一份记录只有页数与耗时。每增加2页，耗时增加量约9、13.5、18.2秒。直线每增加相同页数，预测增加量却固定。可以从页数构造<b>x²这一列</b>，让模型能表达弯曲，叫多项式回归。</p><div class=\"ml-table-wrap\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">比较</th><th scope=\"col\">多元回归</th><th scope=\"col\">多项式回归（本课二次例）</th></tr></thead><tbody><tr><td>输入从哪里来</td><td>测量页数和图片数</td><td>测量页数，再算页数平方</td></tr><tr><td>模型形式</td><td>ŷ=w₁x₁+w₂x₂+b</td><td>ŷ=w₁x+w₂x²+b</td></tr><tr><td>需要学习什么</td><td>w₁、w₂、b</td><td>w₁、w₂、b</td></tr></tbody></table></div><div class=\"ml-note\">增加一个真实测量的线索，和从同一线索算出平方列，是两件事。它们也可以结合使用，本课先分开讲。</div><details id=\"mlmDataRecords\" class=\"ml-deeper\"><summary>查看本课全部数据：两份案例、各自的训练与验证</summary><p>全部为课堂合成记录，不是真实打印机测量。数据在课程设计时已固定；真实耗时y用于核对，不能放进输入列。</p><h3>案例A：多元回归 · 12条训练</h3><div class=\"ml-table-wrap\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">编号</th><th scope=\"col\">页数x₁</th><th scope=\"col\">图片数x₂</th><th scope=\"col\">真实耗时y（秒）</th></tr></thead><tbody><tr><td>1</td><td>2</td><td>0</td><td>5.4</td></tr><tr><td>2</td><td>2</td><td>2</td><td>10.8</td></tr><tr><td>3</td><td>2</td><td>4</td><td>17.1</td></tr><tr><td>4</td><td>4</td><td>0</td><td>8.7</td></tr><tr><td>5</td><td>4</td><td>2</td><td>15.2</td></tr><tr><td>6</td><td>4</td><td>4</td><td>20.6</td></tr><tr><td>7</td><td>6</td><td>0</td><td>13.1</td></tr><tr><td>8</td><td>6</td><td>2</td><td>18.9</td></tr><tr><td>9</td><td>6</td><td>4</td><td>25.3</td></tr><tr><td>10</td><td>8</td><td>0</td><td>16.8</td></tr><tr><td>11</td><td>8</td><td>2</td><td>23.4</td></tr><tr><td>12</td><td>8</td><td>4</td><td>28.7</td></tr></tbody></table></div><h3>案例A：4条验证</h3><div class=\"ml-table-wrap\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">编号</th><th scope=\"col\">页数x₁</th><th scope=\"col\">图片数x₂</th><th scope=\"col\">真实耗时y（秒）</th></tr></thead><tbody><tr><td>1</td><td>3</td><td>1</td><td>10.1</td></tr><tr><td>2</td><td>5</td><td>3</td><td>20.2</td></tr><tr><td>3</td><td>7</td><td>0</td><td>15.3</td></tr><tr><td>4</td><td>9</td><td>2</td><td>24.8</td></tr></tbody></table></div><h3>案例B：曲线回归 · 8条训练</h3><div class=\"ml-table-wrap\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">编号</th><th scope=\"col\">页数x</th><th scope=\"col\">真实耗时y（秒）</th></tr></thead><tbody><tr><td>1</td><td>1</td><td>3.2</td></tr><tr><td>2</td><td>2</td><td>5.1</td></tr><tr><td>3</td><td>3</td><td>10</td></tr><tr><td>4</td><td>4</td><td>14.1</td></tr><tr><td>5</td><td>5</td><td>21.2</td></tr><tr><td>6</td><td>6</td><td>27.6</td></tr><tr><td>7</td><td>7</td><td>37.3</td></tr><tr><td>8</td><td>8</td><td>45.8</td></tr></tbody></table></div><h3>案例B：4条验证</h3><div class=\"ml-table-wrap\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">编号</th><th scope=\"col\">页数x</th><th scope=\"col\">真实耗时y（秒）</th></tr></thead><tbody><tr><td>1</td><td>1.5</td><td>4.3</td></tr><tr><td>2</td><td>3.5</td><td>11.5</td></tr><tr><td>3</td><td>5.5</td><td>24.35</td></tr><tr><td>4</td><td>7.5</td><td>41.25</td></tr></tbody></table></div><p>这两份案例不是同一批记录，MSE只在各自案例内比较。</p></details>"
  },
  {
   "title": "两个输入，怎样一起学习参数？",
   "short": "推导多元回归",
   "duration": "14分钟",
   "html": "<p class=\"ml-lead\">多了一个输入，做法仍是：算预测 → 算误差 → 合成损失 → 根据梯度改参数。</p><h3>1. 先看一次预测怎么算</h3><div class=\"ml-math\" data-tex=\"\\hat y=w_1x_1+w_2x_2+b\">\\hat y=w_1x_1+w_2x_2+b</div><p>x₁是页数，x₂是图片数；w₁、w₂是各自的系数，b是截距，ŷ读作“y帽”，表示预测值。<b>先手动举例</b>取w₁=2、w₂=3、b=1，打印4页、含2张图：</p><div class=\"ml-math\" data-tex=\"\\hat y=2\\times4+3\\times2+1=15\\text{ 秒}\">\\hat y=2\\times4+3\\times2+1=15\\text{ 秒}</div><p>固定图片数，每多1页，预测多w₁秒；固定页数，每多1张图，预测多w₂秒。b是两输入都为0时公式给出的值，不一定代表真实开机耗时。示例参数2、3、1是为了方便理解；真正参数要由训练数据确定。</p><h3>2. 一条误差，怎样变成整批损失？</h3><p>第i条误差eᵢ=预测−真实。第5条是4页、2张图、真实15.2秒，用刚才的示例参数，e₅=15−15.2=−0.2秒；平方误差为0.04秒²。</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}e_i&amp;=w_1x_{i1}+w_2x_{i2}+b-y_i\\\\J(w_1,w_2,b)&amp;=\\frac1n\\sum_{i=1}^{n}e_i^2\\\\&amp;=\\frac1n\\sum_{i=1}^{n}(w_1x_{i1}+w_2x_{i2}+b-y_i)^2\\end{aligned}\">\\begin{aligned}e_i&amp;=w_1x_{i1}+w_2x_{i2}+b-y_i\\\\J(w_1,w_2,b)&amp;=\\frac1n\\sum_{i=1}^{n}e_i^2\\\\&amp;=\\frac1n\\sum_{i=1}^{n}(w_1x_{i1}+w_2x_{i2}+b-y_i)^2\\end{aligned}</div><p>n=12是训练记录条数，i是行编号；xᵢ₁、xᵢ₂表示第i行的两个输入，Σ表示把12行加起来。J就是MSE（平均平方误差）：先各自平方，最后取平均；单位为秒²，越小表示在这批数据上拟合越贴近。</p><h3>3. 为什么三个梯度长这样？</h3><p>∂表示只改变某个参数、暂时固定其他参数。对每条eᵢ²求导，外层平方带出2eᵢ，再乘误差对该参数的导数（链式法则）：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\frac{\\partial e_i}{\\partial w_1}&amp;=x_{i1},\\quad\\frac{\\partial e_i}{\\partial w_2}=x_{i2},\\quad\\frac{\\partial e_i}{\\partial b}=1\\\\\\frac{\\partial(e_i^2)}{\\partial w_1}&amp;=2e_i x_{i1}\\\\\\frac{\\partial(e_i^2)}{\\partial w_2}&amp;=2e_i x_{i2}\\\\\\frac{\\partial(e_i^2)}{\\partial b}&amp;=2e_i\\end{aligned}\">\\begin{aligned}\\frac{\\partial e_i}{\\partial w_1}&amp;=x_{i1},\\quad\\frac{\\partial e_i}{\\partial w_2}=x_{i2},\\quad\\frac{\\partial e_i}{\\partial b}=1\\\\\\frac{\\partial(e_i^2)}{\\partial w_1}&amp;=2e_i x_{i1}\\\\\\frac{\\partial(e_i^2)}{\\partial w_2}&amp;=2e_i x_{i2}\\\\\\frac{\\partial(e_i^2)}{\\partial b}&amp;=2e_i\\end{aligned}</div><p>求和与除以n也一起求导，得到整批损失的三个变化率：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}g_1=\\frac{\\partial J}{\\partial w_1}&amp;=\\frac2n\\sum_i e_i x_{i1}\\\\g_2=\\frac{\\partial J}{\\partial w_2}&amp;=\\frac2n\\sum_i e_i x_{i2}\\\\g_b=\\frac{\\partial J}{\\partial b}&amp;=\\frac2n\\sum_i e_i\\end{aligned}\">\\begin{aligned}g_1=\\frac{\\partial J}{\\partial w_1}&amp;=\\frac2n\\sum_i e_i x_{i1}\\\\g_2=\\frac{\\partial J}{\\partial w_2}&amp;=\\frac2n\\sum_i e_i x_{i2}\\\\g_b=\\frac{\\partial J}{\\partial b}&amp;=\\frac2n\\sum_i e_i\\end{aligned}</div><p><b>三个梯度都要看全部12行。</b>例如用旧参数(1,1,0)，第1行预测2秒、误差−3.4；它对g₁的贡献是2×(−3.4)×2÷12≈−1.133333，不是整个g₁。</p><details class=\"ml-deeper\"><summary>展开12行，核对三个加总从哪里来</summary><div class=\"ml-table-wrap\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">行</th><th scope=\"col\">eᵢ（秒）</th><th scope=\"col\">eᵢxᵢ₁</th><th scope=\"col\">eᵢxᵢ₂</th></tr></thead><tbody><tr><td>1</td><td>-3.4</td><td>-6.8</td><td>0.0</td></tr><tr><td>2</td><td>-6.8</td><td>-13.6</td><td>-13.6</td></tr><tr><td>3</td><td>-11.1</td><td>-22.2</td><td>-44.4</td></tr><tr><td>4</td><td>-4.7</td><td>-18.8</td><td>0.0</td></tr><tr><td>5</td><td>-9.2</td><td>-36.8</td><td>-18.4</td></tr><tr><td>6</td><td>-12.6</td><td>-50.4</td><td>-50.4</td></tr><tr><td>7</td><td>-7.1</td><td>-42.6</td><td>0.0</td></tr><tr><td>8</td><td>-10.9</td><td>-65.4</td><td>-21.8</td></tr><tr><td>9</td><td>-15.3</td><td>-91.8</td><td>-61.2</td></tr><tr><td>10</td><td>-8.8</td><td>-70.4</td><td>0.0</td></tr><tr><td>11</td><td>-13.4</td><td>-107.2</td><td>-26.8</td></tr><tr><td>12</td><td>-16.7</td><td>-133.6</td><td>-66.8</td></tr></tbody></table></div><p>三列分别加总为−120、−659.6、−303.4；每个加总乘2/12。误差平方加总为1385.7，除以12得初始MSE=115.475。</p></details><h3>4. 用具体数字，真正走一步</h3><p>从旧参数w₁=1、w₂=1、b=0开始，刚才三个加总给出：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}g_1&amp;=\\tfrac2{12}(-659.6)\\approx-109.933333\\\\g_2&amp;=\\tfrac2{12}(-303.4)\\approx-50.566667\\\\g_b&amp;=\\tfrac2{12}(-120)=-20\\end{aligned}\">\\begin{aligned}g_1&amp;=\\tfrac2{12}(-659.6)\\approx-109.933333\\\\g_2&amp;=\\tfrac2{12}(-303.4)\\approx-50.566667\\\\g_b&amp;=\\tfrac2{12}(-120)=-20\\end{aligned}</div><p>取学习率α=0.005，按“旧值−学习率×梯度”更新。先用同一组旧参数算好全部梯度，再一起改，不能中途把某个新参数代回：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}w_1^{\\rm 新}&amp;=1-0.005(-109.933333)\\approx1.549667\\\\w_2^{\\rm 新}&amp;=1-0.005(-50.566667)\\approx1.252833\\\\b^{\\rm 新}&amp;=0-0.005(-20)=0.1\\end{aligned}\">\\begin{aligned}w_1^{\\rm 新}&amp;=1-0.005(-109.933333)\\approx1.549667\\\\w_2^{\\rm 新}&amp;=1-0.005(-50.566667)\\approx1.252833\\\\b^{\\rm 新}&amp;=0-0.005(-20)=0.1\\end{aligned}</div><p>新参数重新预测12条，MSE约为53.193821。梯度告诉改动方向，学习率控制改动幅度；一步还没有学完，要继续重算。学习率过大可能使损失反而增加。</p><details class=\"ml-deeper\"><summary>进阶推导：不一轮轮走，怎样直接求最小二乘解？</summary><p>令三个梯度为0，去掉共同因子2/n，把eᵢ的表达式代入。第一条以页数为权重，第二条以图片数为权重，第三条直接加总：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}w_1\\sum x_{i1}^2+w_2\\sum x_{i1}x_{i2}+b\\sum x_{i1}&amp;=\\sum x_{i1}y_i\\\\w_1\\sum x_{i1}x_{i2}+w_2\\sum x_{i2}^2+b\\sum x_{i2}&amp;=\\sum x_{i2}y_i\\\\w_1\\sum x_{i1}+w_2\\sum x_{i2}+nb&amp;=\\sum y_i\\end{aligned}\">\\begin{aligned}w_1\\sum x_{i1}^2+w_2\\sum x_{i1}x_{i2}+b\\sum x_{i1}&amp;=\\sum x_{i1}y_i\\\\w_1\\sum x_{i1}x_{i2}+w_2\\sum x_{i2}^2+b\\sum x_{i2}&amp;=\\sum x_{i2}y_i\\\\w_1\\sum x_{i1}+w_2\\sum x_{i2}+nb&amp;=\\sum y_i\\end{aligned}</div><p>从训练表算出Σx₁²=360、Σx₂²=80、Σx₁x₂=120、Σx₁=60、Σx₂=24；三个右边分别是1139.6、503.4、204：</p><div class=\"ml-math\" data-tex=\"\\begin{cases}360w_1+120w_2+60b=1139.6\\\\120w_1+80w_2+24b=503.4\\\\60w_1+24w_2+12b=204\\end{cases}\">\\begin{cases}360w_1+120w_2+60b=1139.6\\\\120w_1+80w_2+24b=503.4\\\\60w_1+24w_2+12b=204\\end{cases}</div><p>第三式乘5，从第一式减去，得60w₁=119.6；第三式乘2，从第二式减去，得32w₂=95.4。最后代回第三式：</p><div class=\"ml-math\" data-tex=\"w_1\\approx1.993333,\\quad w_2=2.98125,\\quad b\\approx1.070833\">w_1\\approx1.993333,\\quad w_2=2.98125,\\quad b\\approx1.070833</div><p>为什么梯度为0真是最低？设这一解的误差为eᵢ*，再把参数任意改变Δw₁、Δw₂、Δb，每条预测改变δᵢ=Δw₁xᵢ₁+Δw₂xᵢ₂+Δb：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}J_{\\rm 改后}-J_*&amp;=\\frac1n\\sum_i[(e_i^*+\\delta_i)^2-(e_i^*)^2]\\\\&amp;=\\frac2n\\sum_i e_i^*\\delta_i+\\frac1n\\sum_i\\delta_i^2\\\\&amp;=\\frac1n\\sum_i\\delta_i^2\\ge0\\end{aligned}\">\\begin{aligned}J_{\\rm 改后}-J_*&amp;=\\frac1n\\sum_i[(e_i^*+\\delta_i)^2-(e_i^*)^2]\\\\&amp;=\\frac2n\\sum_i e_i^*\\delta_i+\\frac1n\\sum_i\\delta_i^2\\\\&amp;=\\frac1n\\sum_i\\delta_i^2\\ge0\\end{aligned}</div><p>中间交叉项为0，因为三个梯度为0，即Σeᵢ*xᵢ₁=Σeᵢ*xᵢ₂=Σeᵢ*=0。任何改动都无法使训练MSE更低，所以得到全局最小值。实际工具用稳定的最小二乘算法求解，通常不手算联立方程或显式求逆。</p></details>"
  },
  {
   "title": "多加一列平方，直线怎样变成曲线？",
   "short": "看懂多项式回归",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">不需要测量一个新东西：从已有的页数x，算出x²作为新特征。</p><h3>1. “4变成4和16”是什么意思？</h3><div class=\"ml-table-wrap\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">原页数x</th><th scope=\"col\">新特征第1列x</th><th scope=\"col\">新特征第2列x²</th></tr></thead><tbody><tr><td>2</td><td>2</td><td>4</td></tr><tr><td>4</td><td>4</td><td>16</td></tr><tr><td>6</td><td>6</td><td>36</td></tr></tbody></table></div><p>打印4页这<b>一条记录</b>，现在用[4,16]两列来描述。16是4²，不是16页，也不是多了一条记录。把新列记为z₁=x、z₂=x²：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\hat y&amp;=w_1z_1+w_2z_2+b\\\\&amp;=w_1x+w_2x^2+b\\end{aligned}\">\\begin{aligned}\\hat y&amp;=w_1z_1+w_2z_2+b\\\\&amp;=w_1x+w_2x^2+b\\end{aligned}</div><p>为方便手算，暂取w₁=1、w₂=0.6、b=1。x=4时，ŷ=1×4+0.6×16+1=14.6秒。<b>这是手算示例，还没有训练。</b>后面的Python会学出另一组参数。</p><div id=\"mlmFeatureVisual\" data-mlm-visual-slot=\"features\"></div><h3>2. 为什么这条线会弯？</h3><p>直线每多1页总是增加w₁秒；加入平方项后，多1页的增加量变成：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\hat y(x+1)-\\hat y(x)&amp;=w_1+w_2[(x+1)^2-x^2]\\\\&amp;=w_1+w_2(2x+1)\\end{aligned}\">\\begin{aligned}\\hat y(x+1)-\\hat y(x)&amp;=w_1+w_2[(x+1)^2-x^2]\\\\&amp;=w_1+w_2(2x+1)\\end{aligned}</div><p>因为(x+1)²=x²+2x+1。增加量现在会随x变化：示例从4到5页，预测从14.6变成21秒，增加6.4秒；从5到6页则增加7.6秒。因此能表达“页数越多，增加得越快”。当w₂=0，就退回直线。</p><h3>3. 曲线为什么还能用线性回归训练？</h3><p>这里“线性”看的是<b>参数怎样参与运算</b>：w₁、w₂只各乘一个已知特征，然后相加，没有参数的平方或两个参数相乘。输入x可以先平方，再交给线性回归工具学习。</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}e_i&amp;=w_1x_i+w_2x_i^2+b-y_i\\\\J&amp;=\\frac1n\\sum_i e_i^2\\\\\\frac{\\partial J}{\\partial w_2}&amp;=\\frac1n\\sum_i2e_i\\frac{\\partial e_i}{\\partial w_2}\\\\&amp;=\\frac2n\\sum_i e_i x_i^2\\end{aligned}\">\\begin{aligned}e_i&amp;=w_1x_i+w_2x_i^2+b-y_i\\\\J&amp;=\\frac1n\\sum_i e_i^2\\\\\\frac{\\partial J}{\\partial w_2}&amp;=\\frac1n\\sum_i2e_i\\frac{\\partial e_i}{\\partial w_2}\\\\&amp;=\\frac2n\\sum_i e_i x_i^2\\end{aligned}</div><p>与上一节同一个求导方法，只把第二列从图片数换成x²；w₁和b的梯度分别仍是(2/n)Σeᵢxᵢ、(2/n)Σeᵢ。因此，<b>图形可以弯，对参数仍然线性</b>。而ŷ=w₁²x+b对w₁就不是线性的。</p><p>一次模型学习w₁、b，共2个参数；二次多一个w₂，共3个；三次再多w₃，共4个。“二次”指最高幂x²，不是训练2轮。</p>"
  },
  {
   "title": "学出来的模型，怎样判断有没有用？",
   "short": "读懂训练与验证",
   "duration": "7分钟",
   "html": "<p class=\"ml-lead\">训练负责找参数；验证负责检查：换成没参与学习的记录，预测是否仍然贴近真实值。</p><h3>1. 多一个测量线索，解决了什么？</h3><p>下表是同一12条训练记录拟合、同一4条验证记录检查的<b>参考结果</b>。表格供阅读，下一节Python显示实际运行结果。</p><div class=\"ml-table-wrap\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">案例A的输入</th><th scope=\"col\">训练MSE（秒²）</th><th scope=\"col\">验证MSE（秒²）</th></tr></thead><tbody><tr><td>只有页数</td><td>23.774778</td><td>12.773933</td></tr><tr><td>页数＋图片数</td><td>0.073840</td><td>0.039648</td></tr></tbody></table></div><p>加入图片数后，能够区分“页数相同、图片数不同”的记录。学得的公式为：</p><div class=\"ml-math\" data-tex=\"\\hat y\\approx1.993333x_1+2.98125x_2+1.070833\">\\hat y\\approx1.993333x_1+2.98125x_2+1.070833</div><p>4页、2张图的预测约15.006667秒；真实是15.2秒，误差约−0.193333秒。参数与前面手动举例的2、3、1接近，但并不完全相同。</p><h3>2. 多项式次数越高，一定越好吗？</h3><div class=\"ml-table-wrap\"><table class=\"ml-table\"><thead><tr><th scope=\"col\">案例B的模型</th><th scope=\"col\">参数数目</th><th scope=\"col\">训练MSE（秒²）</th><th scope=\"col\">验证MSE（秒²）</th></tr></thead><tbody><tr><td>1次</td><td>2</td><td>7.115193</td><td>5.947918</td></tr><tr><td>2次</td><td>3</td><td>0.243757</td><td>0.052860</td></tr><tr><td>3次</td><td>4</td><td>0.218525</td><td>0.028112</td></tr></tbody></table></div><p>这份数据中二次比一次改善明显，三次的验证MSE也略低。<b>不能因此推断次数越高永远越好。</b>增加项后，原模型仍是可选方案（把新增系数置0即可），所以充分求解时，训练MSE不会更大；验证数据没参加求解，验证MSE没有这个保证。</p><p>二次拟合的参考公式是ŷ≈1.031548x+0.572024x²+1.308929；打印4页预测约14.5875秒。它和第03节手算示例14.6接近，来源却不同：一组人为指定，一组从8条记录学习。</p><h3>3. 读结果时，记住这三点</h3><p>① 两个案例的数据不同，不能用它们的MSE高低互相排名。② 本课用验证比较方案；若要正式验收，还需另留独立测试，本课没有独立测试。③ 训练页数是1～8，把公式用到30页属于外推，算得出数不等于预测可靠。</p><details class=\"ml-deeper\"><summary>为什么以前要缩放？本课短代码为什么没有？</summary><p>x在1～8，x²在1～64，数值范围更大。若用梯度下降，不同方向可能难以共用一个合适的学习率。标准化让每列减去训练均值μ，再除以训练标准差s：</p><div class=\"ml-math\" data-tex=\"z_j=\\frac{f_j-\\mu_j}{s_j}\">z_j=\\frac{f_j-\\mu_j}{s_j}</div><p>f₁=x、f₂=x²，二次案例的训练均值分别为4.5、25.5；标准差按各列离均值的平方取平均、再开方。验证和新记录都沿用训练的μ、s，不能重新各算一套。</p><p>缩放只改变参数的表示。若缩放后的公式是ŷ=a₁z₁+a₂z₂+c，代回并展开：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\hat y&amp;=\\frac{a_1}{s_1}f_1+\\frac{a_2}{s_2}f_2\\\\&amp;\\quad+c-\\frac{a_1\\mu_1}{s_1}-\\frac{a_2\\mu_2}{s_2}\\\\w_j&amp;=a_j/s_j,\\quad b=c-\\sum_j a_j\\mu_j/s_j\\end{aligned}\">\\begin{aligned}\\hat y&amp;=\\frac{a_1}{s_1}f_1+\\frac{a_2}{s_2}f_2\\\\&amp;\\quad+c-\\frac{a_1\\mu_1}{s_1}-\\frac{a_2\\mu_2}{s_2}\\\\w_j&amp;=a_j/s_j,\\quad b=c-\\sum_j a_j\\mu_j/s_j\\end{aligned}</div><p>预测并没有因此换成别的模型。本课代码直接调用LinearRegression的最小二乘求解，低次、数值适中的小数据可直接使用；不再要求编写缩放管道和参数还原代码。它与梯度下降是在求同一个训练MSE的低处，计算方法不同。</p></details>"
  },
  {
   "title": "四格短Python，核对两种回归",
   "short": "运行短代码核对",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">代码已写好：准备数据 → 学习两个输入 → 学习平方特征 → 比较次数。按顺序运行即可。</p><p>先读每格下面的解释，再核对输出。可以只把③的degree改为1或3，重跑③，观察特征列、参数数目和4页预测怎样改变；④始终独立比较1、2、3次。</p><div id=\"mlmPythonControls\"></div><div data-mlm-code-slot=\"data\"></div><div data-mlm-code-slot=\"multi\"></div><div data-mlm-code-slot=\"curve\"></div><div data-mlm-code-slot=\"compare\"></div><div id=\"mlmReflection\"></div><section class=\"ml-finish\"><h3>学完带走讲义与记录</h3><p>填写并点击“保存这份说明”后，再下载学习记录TXT交给老师。TXT包含题目、学生信息和已保存回答；Notebook保留完整讲义、代码与实际输出。</p><p>客户端无需安装Python，运行资源随本站和便携版提供。Notebook包含讲义、公式推导、完整数据、当前代码与实际输出。菜单往返保留草稿，刷新重来；需要留存请在这里下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-mlm-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-mlm-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reference": {
  "multi": [
   {
    "task": "multi",
    "choice": "pages",
    "weights": [
     1.9933333333333334
    ],
    "bias": 7.033333333333337,
    "train": 23.774777777777786,
    "valid": 12.773933333333346
   },
   {
    "task": "multi",
    "choice": "both",
    "weights": [
     1.9933333333333334,
     2.9812500000000006
    ],
    "bias": 1.0708333333333364,
    "train": 0.0738402777777776,
    "valid": 0.03964817708333273
   }
  ],
  "curve": [
   {
    "task": "curve",
    "choice": 1,
    "weights": [
     6.179761904761905
    ],
    "bias": -7.271428571428572,
    "train": 7.11519345238095,
    "valid": 5.947918438208614
   },
   {
    "task": "curve",
    "choice": 2,
    "weights": [
     1.031547619047621,
     0.5720238095238094
    ],
    "bias": 1.308928571428563,
    "train": 0.2437574404761912,
    "valid": 0.05285982231434238
   },
   {
    "task": "curve",
    "choice": 3,
    "weights": [
     0.08217893217893414,
     0.8208874458874456,
     -0.01843434343434342
    ],
    "bias": 2.2214285714285644,
    "train": 0.21852543290043178,
    "valid": 0.02811223995667485
   }
  ],
  "start": {
   "theta": [
    1,
    1,
    0
   ],
   "rows": [
    {
     "x1": 2,
     "x2": 0,
     "y": 5.4,
     "prediction": 2,
     "error": -3.4000000000000004,
     "squared": 11.560000000000002,
     "contribution": [
      -1.1333333333333335,
      0,
      -0.5666666666666668
     ]
    },
    {
     "x1": 2,
     "x2": 2,
     "y": 10.8,
     "prediction": 4,
     "error": -6.800000000000001,
     "squared": 46.24000000000001,
     "contribution": [
      -2.266666666666667,
      -2.266666666666667,
      -1.1333333333333335
     ]
    },
    {
     "x1": 2,
     "x2": 4,
     "y": 17.1,
     "prediction": 6,
     "error": -11.100000000000001,
     "squared": 123.21000000000004,
     "contribution": [
      -3.7000000000000006,
      -7.400000000000001,
      -1.8500000000000003
     ]
    },
    {
     "x1": 4,
     "x2": 0,
     "y": 8.7,
     "prediction": 4,
     "error": -4.699999999999999,
     "squared": 22.089999999999993,
     "contribution": [
      -3.133333333333333,
      0,
      -0.7833333333333332
     ]
    },
    {
     "x1": 4,
     "x2": 2,
     "y": 15.2,
     "prediction": 6,
     "error": -9.2,
     "squared": 84.63999999999999,
     "contribution": [
      -6.133333333333333,
      -3.0666666666666664,
      -1.5333333333333332
     ]
    },
    {
     "x1": 4,
     "x2": 4,
     "y": 20.6,
     "prediction": 8,
     "error": -12.600000000000001,
     "squared": 158.76000000000005,
     "contribution": [
      -8.4,
      -8.4,
      -2.1
     ]
    },
    {
     "x1": 6,
     "x2": 0,
     "y": 13.1,
     "prediction": 6,
     "error": -7.1,
     "squared": 50.41,
     "contribution": [
      -7.099999999999999,
      0,
      -1.1833333333333333
     ]
    },
    {
     "x1": 6,
     "x2": 2,
     "y": 18.9,
     "prediction": 8,
     "error": -10.899999999999999,
     "squared": 118.80999999999997,
     "contribution": [
      -10.899999999999999,
      -3.633333333333333,
      -1.8166666666666664
     ]
    },
    {
     "x1": 6,
     "x2": 4,
     "y": 25.3,
     "prediction": 10,
     "error": -15.3,
     "squared": 234.09000000000003,
     "contribution": [
      -15.300000000000002,
      -10.200000000000001,
      -2.5500000000000003
     ]
    },
    {
     "x1": 8,
     "x2": 0,
     "y": 16.8,
     "prediction": 8,
     "error": -8.8,
     "squared": 77.44000000000001,
     "contribution": [
      -11.733333333333334,
      0,
      -1.4666666666666668
     ]
    },
    {
     "x1": 8,
     "x2": 2,
     "y": 23.4,
     "prediction": 10,
     "error": -13.399999999999999,
     "squared": 179.55999999999997,
     "contribution": [
      -17.866666666666664,
      -4.466666666666666,
      -2.233333333333333
     ]
    },
    {
     "x1": 8,
     "x2": 4,
     "y": 28.7,
     "prediction": 12,
     "error": -16.7,
     "squared": 278.89,
     "contribution": [
      -22.266666666666666,
      -11.133333333333333,
      -2.783333333333333
     ]
    }
   ],
   "gradient": [
    -109.93333333333334,
    -50.56666666666667,
    -20
   ],
   "loss": 115.47500000000002
  },
  "first": {
   "theta": [
    1.5496666666666667,
    1.2528333333333332,
    0.1
   ],
   "rows": [
    {
     "x1": 2,
     "x2": 0,
     "y": 5.4,
     "prediction": 3.1993333333333336,
     "error": -2.2006666666666668,
     "squared": 4.842933777777779,
     "contribution": [
      -0.7335555555555556,
      0,
      -0.3667777777777778
     ]
    },
    {
     "x1": 2,
     "x2": 2,
     "y": 10.8,
     "prediction": 5.705,
     "error": -5.095000000000001,
     "squared": 25.959025000000008,
     "contribution": [
      -1.6983333333333335,
      -1.6983333333333335,
      -0.8491666666666667
     ]
    },
    {
     "x1": 2,
     "x2": 4,
     "y": 17.1,
     "prediction": 8.210666666666667,
     "error": -8.889333333333335,
     "squared": 79.02024711111113,
     "contribution": [
      -2.9631111111111115,
      -5.926222222222223,
      -1.4815555555555557
     ]
    },
    {
     "x1": 4,
     "x2": 0,
     "y": 8.7,
     "prediction": 6.298666666666667,
     "error": -2.4013333333333327,
     "squared": 5.766401777777775,
     "contribution": [
      -1.6008888888888884,
      0,
      -0.4002222222222221
     ]
    },
    {
     "x1": 4,
     "x2": 2,
     "y": 15.2,
     "prediction": 8.804333333333334,
     "error": -6.395666666666665,
     "squared": 40.904552111111094,
     "contribution": [
      -4.263777777777777,
      -2.1318888888888883,
      -1.0659444444444441
     ]
    },
    {
     "x1": 4,
     "x2": 4,
     "y": 20.6,
     "prediction": 11.31,
     "error": -9.290000000000001,
     "squared": 86.30410000000002,
     "contribution": [
      -6.193333333333334,
      -6.193333333333334,
      -1.5483333333333336
     ]
    },
    {
     "x1": 6,
     "x2": 0,
     "y": 13.1,
     "prediction": 9.398,
     "error": -3.702,
     "squared": 13.704804,
     "contribution": [
      -3.702,
      0,
      -0.617
     ]
    },
    {
     "x1": 6,
     "x2": 2,
     "y": 18.9,
     "prediction": 11.903666666666666,
     "error": -6.996333333333332,
     "squared": 48.948680111111095,
     "contribution": [
      -6.996333333333332,
      -2.332111111111111,
      -1.1660555555555554
     ]
    },
    {
     "x1": 6,
     "x2": 4,
     "y": 25.3,
     "prediction": 14.409333333333333,
     "error": -10.890666666666668,
     "squared": 118.60662044444447,
     "contribution": [
      -10.890666666666668,
      -7.260444444444445,
      -1.8151111111111113
     ]
    },
    {
     "x1": 8,
     "x2": 0,
     "y": 16.8,
     "prediction": 12.497333333333334,
     "error": -4.302666666666667,
     "squared": 18.51294044444445,
     "contribution": [
      -5.736888888888889,
      0,
      -0.7171111111111111
     ]
    },
    {
     "x1": 8,
     "x2": 2,
     "y": 23.4,
     "prediction": 15.003,
     "error": -8.396999999999998,
     "squared": 70.50960899999997,
     "contribution": [
      -11.195999999999998,
      -2.7989999999999995,
      -1.3994999999999997
     ]
    },
    {
     "x1": 8,
     "x2": 4,
     "y": 28.7,
     "prediction": 17.50866666666667,
     "error": -11.19133333333333,
     "squared": 125.24594177777769,
     "contribution": [
      -14.921777777777772,
      -7.460888888888886,
      -1.8652222222222214
     ]
    }
   ],
   "gradient": [
    -70.89666666666666,
    -35.80222222222222,
    -13.292
   ],
   "loss": 53.1938212962963,
   "iteration": 1
  },
  "demo": {
   "weights": [
    1,
    0.6
   ],
   "bias": 1
  }
 },
 "reflection": {
  "question": "第1题 · 多一个输入解决什么：4页、0张图与4页、2张图的真实耗时不同。为什么只用ŷ=wx+b无法区分它们？改用ŷ=2x₁+3x₂+1后，请分别算预测，并解释在固定页数时系数3的含义。“多元”是否表示预测多个结果？",
  "application": "第2题 · 平方列从哪里来：某条记录页数x=3，二次模型为ŷ=1×x+0.6×x²+1。请写出输入的两列、预测值及需要学习的参数个数，并解释：新增平方列是否增加了样本条数？预测图是曲线，为什么仍能用线性回归训练？",
  "reason": "第3题 · 次数高就更好吗：同一训练集上，三次多项式可以把x³系数设为0，退回二次模型。请据此解释：充分求解且无额外正则化时，三次的最优训练MSE为什么不会更大？这能否保证验证MSE也更小？选模型时还要看什么数据？"
 },
 "number": 6,
 "title": "多元与多项式回归"
}));
