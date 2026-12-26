'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNConvolutionContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "number": 10,
 "title": "卷积怎样从图片中找线索？",
 "series": "神经网络与生成",
 "chapters": [
  {
   "short": "图片是数字",
   "title": "图片怎样变成数字？",
   "duration": "6分钟",
   "html": "<p class=\"ml-lead\">前面网络接收温度、评分等数值。图片也能交给网络：先把每个像素的明暗写成数，再按原来的位置排列。</p><p>本课使用同一张8×8合成黑白图案：<b>0是黑色，1是白色</b>，共64个像素。真实灰度图片还可以有0到1之间的数，表示中间亮度。这里不处理彩色图片。</p><div id=\"nnc10ImageVisual\"></div><p>矩阵从上往下数行、从左往右数列；页面用第1行、第1列开始报位置，Python数组从0开始编号。上图白线在第4列，对应Python的列索引3。它是图像行列，不是纵轴向上的平面坐标。</p><h3>为什么先看一小块？</h3><p>一个像素只能告诉我们一个位置亮不亮；相邻几个像素一起看，才可能看到一段边缘或线条。卷积先看局部，再到别的位置检查。把图摊成一长串仍可输入全连接网络，但普通全连接层本身不会专门约束“只看相邻位置、到处共用同一组权重”。</p>"
  },
  {
   "short": "手算一个格",
   "title": "一个小窗口，怎样算出一个新数字？",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">卷积核就是一小张权重表。让3×3的权重表对准3×3像素，逐个相乘，再把9个乘积加起来，最后加偏置。仍然是前面学过的“加权求和”。</p><p>先用人为设计的竖细线卷积核。中间列权重为2，两侧为−1；偏置b=0。正权重鼓励对应位置亮，负权重会扣分。<b>它关注中间亮、两侧暗的竖细线</b>，不是任何竖向图案都必然高分。</p><div class=\"ml-math\" data-tex=\"W=\\begin{bmatrix}-1&amp;2&amp;-1\\\\-1&amp;2&amp;-1\\\\-1&amp;2&amp;-1\\end{bmatrix},\\quad X_{\\rm patch}=\\begin{bmatrix}0&amp;1&amp;0\\\\0&amp;1&amp;0\\\\0&amp;1&amp;0\\end{bmatrix},\\quad b=0\"></div><div class=\"ml-math\" data-tex=\"z=(0\\times(-1)+1\\times2+0\\times(-1))\\times3+0=6\"></div><p>如果9格全是1，每行的乘积和为−1+2−1=0，三行仍是0。因此响应高低取决于局部排列，不只是白色像素数量。</p><div id=\"nnc10ManualVisual\"></div><h3>把9次计算写成一个公式</h3><div class=\"ml-math\" data-tex=\"z_{r,c}=\\sum_{i=0}^{2}\\sum_{j=0}^{2} X_{r+i,c+j}W_{i,j}+b\"></div><p>X是输入图片，W是卷积核，b是偏置。r、c是输出格子的行列索引，i、j是在小窗口内移动的索引。两个求和号表示：先把每一行的3个乘积相加，再把3行相加。这一式使用步长1、不补零，索引从0开始。</p><p><b>响应可以是负数，也可以大于1</b>，它不是概率。ReLU若接在后面才把负数改成0；本课展示加偏置后的原始响应，先不加激活。数学教材里的严格卷积会把核翻转；深度学习层通常不翻转，严格名称是互相关，本课沿用“卷积”的常见叫法。</p>"
  },
  {
   "short": "滑动得特征图",
   "title": "窗口滑过去，怎样得到特征图？",
   "duration": "11分钟",
   "html": "<p class=\"ml-lead\">算完一个位置，窗口向右移动一格，用同一组权重再算。走到本行最右边，就回到下一行的第一个位置。</p><p><b>先点“计算这一格”，再点“移动一步”</b>；也可以自动演示。输出图只显示已经计算的数。点击输出格子可回看来源，未计算的格子需要你再点计算。</p><div id=\"nnc10SlideVisual\"></div><p>一张输出图叫一张<b>特征图</b>。每一格说明这个卷积核对相应局部的响应程度；高响应不能直接解释成“这一定是某个物体”。换一个卷积核，就换了一种检查方式，也会得到不同的特征图。</p><p>“关注竖细线”比较中间列与两侧；“关注竖向边缘”比较右侧与左侧亮度。两者找的线索不同。这里的卷积核都由人指定，只演示计算；换图或换核会清空动画结果，便于从头比较。</p><details class=\"nnc10-derivation\"><summary>图案挪一个位置，输出会怎样？</summary><p>若局部图案平移，且仍在可计算的范围内，步长1的卷积响应通常也跟着移动，这叫平移等变。它不表示整张特征图不变，也不自动保证最终分类不变；图片边缘、补零与步长都会影响结果。如何汇总局部线索，留到下一课讲。</p></details>"
  },
  {
   "short": "尺寸与共享",
   "title": "为什么共用权重？输出大小怎么算？",
   "duration": "9分钟",
   "html": "<h3>先数窗口能放几个位置</h3><p>输入横向有8格，窗口占3格，左上角索引依次可为0、1、2、3、4、5，一共6个位置。纵向同样有6个，所以输出6×6，共36个数。</p><div class=\"ml-math\" data-tex=\"H_{\\rm out}=8-3+1=6,\\qquad W_{\\rm out}=8-3+1=6\"></div><div class=\"nnc10-callout\"><b>36个输出值 ≠ 36组参数。</b><p>同一个卷积核每到一个位置，使用的始终是相同的9个权重和同一个偏置。因此只有9+1=10个参数，输出值是计算结果，不是需要学习的参数。</p></div><p>如果每个位置各自使用9个权重和1个偏置，需要36×10=360个参数。共享后只需10个，而且不同位置用同一种标准找线索。这里比较的是相同3×3局部连接的两种做法，不是整个全连接网络的参数量。</p><div id=\"nnc10SizeVisual\"></div><h3>这些权重怎样学出来？</h3><p>训练图片经过卷积和后续网络，得到预测，再与真实类别计算损失。反向传播会告诉每个权重该怎样调整。因为一个权重在许多位置被重复使用，<b>各位置对它的梯度贡献要相加</b>，然后一起更新；并不是每个位置学习出一份不同权重。</p><div class=\"ml-math\" data-tex=\"\\frac{\\partial L}{\\partial W_{i,j}}=\\sum_{r,c}\\frac{\\partial L}{\\partial z_{r,c}}X_{r+i,c+j},\\qquad \\frac{\\partial L}{\\partial b}=\\sum_{r,c}\\frac{\\partial L}{\\partial z_{r,c}}\"></div><p>公式用步长1、不补零。对某个输出z求W的导数，就是它乘着的那个像素X；同一W还影响其他输出，所以按链式法则把贡献累加。若损失对一批图片取平均，平均的因子也会通过上游梯度传过来。这一节解释训练怎样接上卷积，本课不进行识别器训练。</p><details class=\"nnc10-derivation\"><summary>展开推导：步长、补零与通用输出公式</summary><p>步长S是窗口每次移动几格；补零P是在图片四周各添P圈0。补出来的0是计算约定，不是拍到的像素。设输入高H、宽D，正方形核边长K，本课不考虑核的空洞。</p><p>补零后横向有D+2P格，最后一个合法窗口的左边不能超过D+2P−K。从0出发、每次走S，能走的次数是⌊(D+2P−K)/S⌋；还要加上起点这个位置。</p><div class=\"ml-math\" data-tex=\"H_{\\rm out}=\\left\\lfloor\\frac{H+2P-K}{S}\\right\\rfloor+1,\\quad D_{\\rm out}=\\left\\lfloor\\frac{D+2P-K}{S}\\right\\rfloor+1\"></div><p>⌊ ⌋表示向下取整。8×8、3×3核：S=1、P=0时为6×6；S=2、P=0时为3×3；S=1、P=1时为8×8。改变S或P会改变输出位置与计算结果，仍不改变该核的10个参数。上方下拉框可以查看窗口位置。</p></details><details class=\"nnc10-derivation\"><summary>进阶补充：多个卷积核与彩色输入的参数量</summary><p>一个灰度输入通道上使用4个3×3卷积核，会得到4张特征图，需要4×(9+1)=40个参数。彩色图常有红、绿、蓝3个输入通道，一个输出通道要在3个通道上各用3×3权重，合并求和后加一个偏置。一般参数量为(K²×输入通道数+1)×输出通道数。空间尺寸与通道数是两回事，下一课会再结合图说明。</p></details>"
  },
  {
   "short": "代码与解释",
   "title": "用短代码核对，再自己解释",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">三格主线代码共28行：准备同一张图片→核对一个窗口→滑动生成特征图。客户端无需安装Python，运行资源随本站提供。动画与代码分别计算；改动画不会自动改写代码。</p><div id=\"nnc10PythonControls\"></div><div data-nnc10-code-slot=\"data\"></div><div data-nnc10-code-slot=\"single\"></div><div data-nnc10-code-slot=\"map\"></div><details class=\"nnc10-derivation\"><summary>代码里的切片与逐项相乘是什么意思？</summary><p>image[r:r+3, c:c+3]从第r行、第c列开始取3行3列，右端点不包含。星号*是对应位置相乘，sum()把9个乘积相加；这里不是矩阵乘法@。np.zeros((6,6))只准备空数组，双层for循环才真正把36个结果填进去。np.set_printoptions仅控制显示小数，不改变计算精度。</p></details><div id=\"nnc10Reflection\"></div><section class=\"ml-finish\"><h3>带走讲义和你的回答</h3><p>先保存说明，再下载TXT交给老师。TXT只收录学生信息、题目和已保存回答；Notebook收录讲义公式、完整代码、实际输出与动画快照。菜单往返保留本页状态，刷新会清空，请及时下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-nnc10-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-nnc10-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 准备8×8图片与3×3卷积核",
   "requires": [],
   "task": "运行后对照第一节：第4列的第2到第7行为白色。",
   "explain": "索引从0开始，image[1:7,3]含6个像素。先保持偏置0；以后可以改成1观察每格都加1。",
   "code": "import numpy as np\nimage = np.zeros((8, 8))\nimage[1:7, 3] = 1\nkernel = np.array([[-1, 2, -1],\n                   [-1, 2, -1],\n                   [-1, 2, -1]])\nbias = 0\nnp.set_printoptions(precision=2, suppress=True)\nprint(\"图片：\\n\", image)"
  },
  {
   "id": "single",
   "chapter": 4,
   "title": "② 逐项相乘，核对一个位置",
   "requires": [
    "data"
   ],
   "task": "先核对结果6；把c改成1，比较同一条白线落在负权重位置时的结果。",
   "explain": "r=1、c=2对应页面第2行第3列输出；窗口取原图第2到4行、第3到5列。全白窗口响应为0（当前b=0）。",
   "code": "r, c = 1, 2\npatch = image[r:r+3, c:c+3]\nproducts = patch * kernel\nprint(\"当前窗口：\\n\", patch)\nprint(\"9个乘积：\\n\", products)\nprint(\"求和再加偏置：\", products.sum() + bias)\nprint(\"全白窗口响应：\", (np.ones((3, 3))*kernel).sum() + bias)"
  },
  {
   "id": "map",
   "chapter": 4,
   "title": "③ 用同一组权重，生成完整特征图",
   "requires": [
    "data",
    "single"
   ],
   "task": "核对6×6输出，再对照第3节动画中的同一位置。",
   "explain": "只演示步长1、不补零。循环里没有重新生成kernel，因此36个位置共享9个权重与1个偏置。这里输出原始响应，没有接ReLU。",
   "code": "height, width = image.shape\nsize = kernel.shape[0]\noutput = np.zeros((height-size+1, width-size+1))\nfor row in range(output.shape[0]):\n    for col in range(output.shape[1]):\n        window = image[row:row+size, col:col+size]\n        output[row, col] = (window*kernel).sum() + bias\nprint(\"特征图：\\n\", output)\nprint(\"输出尺寸：\", output.shape)\nprint(\"参数数量：\", kernel.size + 1)\nprint(\"与单个窗口一致：\", np.isclose(output[r,c], products.sum()+bias))\nprint(\"负值是原始响应，不是概率。\")"
  }
 ],
 "reflection": {
  "question": "第1题 · 手算与线索：使用本课竖细线卷积核、偏置b=0，分别计算“只有中间一列为1、其余为0”和“9格全为1”的响应。写出乘积与求和过程，并说明为什么像素全白却不一定响应更高。",
  "application": "第2题 · 输出与参数：8×8灰度图、3×3卷积核、步长1、不补零，输出多大？为什么输出有36个数，却只需要10个参数？若改成步长2、不补零，输出多大、参数数量变不变？说明计算理由。",
  "reason": "第3题 · 从示例到学习：本课卷积核是谁设置的？真实训练时这些权重根据什么改变？为什么同一权重在各位置产生的梯度贡献要相加？特征图中一个很大的正数能不能直接当作某类别的概率，为什么？"
 },
 "reference": {
  "input_shape": [
   8,
   8
  ],
  "output_shape": [
   6,
   6
  ],
  "kernel": [
   [
    -1,
    2,
    -1
   ],
   [
    -1,
    2,
    -1
   ],
   [
    -1,
    2,
    -1
   ]
  ],
  "bias": 0,
  "stride": 1,
  "padding": 0,
  "parameters": 10,
  "main_lines": 28,
  "convention": "互相关：不翻转核；页面1基行列，代码0基索引；原始响应无ReLU",
  "training": false
 }
}));
