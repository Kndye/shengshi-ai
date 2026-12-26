'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNCNNContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "number": 11,
 "title": "卷积网络怎样逐层认识图案？",
 "series": "神经网络与生成",
 "chapters": [
  {
   "short": "多种局部线索",
   "title": "一个卷积核，够不够？",
   "duration": "7分钟",
   "html": "<p class=\"ml-lead\">第10课学会了用一个小窗口算一张特征图。这一课把后面的层接上：图片怎样一步步变成类别概率？</p><p>仍用同一张8×8黑白图，0黑、1白。让两张3×3权重表分别关注竖细线与横细线，就会得到两张6×6特征图。<b>一个输出通道，可以先理解为一种检查结果单独放在一张图里。</b>两张图对应同一张输入，不是两张原始照片。</p><div id=\"nnn11ChannelsVisual\"></div><p>上面的选择会同时更新本课所有配图；只有三种图案，先保持默认竖线，再换横线或十字观察。图片行从上往下、列从左往右数，页面从1开始编号，Python索引从0开始。</p><p>本课卷积核和分类层参数均<b>人为指定，没有训练</b>。高响应只是局部排列与该核较吻合，核的名称只是说明用途，不代表它只对一种图案有响应。完整识别器怎样训练、能否识别新图片，留到第12课验证。</p><details class=\"nnn11-derivation\"><summary>为什么真实卷积网络可以逐层组合线索？</summary><p>本课先用“一层卷积＋分类层”讲清完整前向计算。更深的网络可以把前一层的多张特征图，作为下一层的多个输入通道；下一层在各通道上分别加权、把结果相加，再加一个偏置。后面一层的一个输出也就间接依赖原图更大的区域。</p><p>没有池化、步长均为1时，第一层3×3输出依赖原图3×3区域，再接3×3层，一个输出可依赖原图5×5区域：3+(3−1)=5。这叫感受野扩大。训练可能让不同层组合出更复杂线索，但不能保证每个通道都恰好有一个人能命名的含义。</p></details>"
  },
  {
   "short": "ReLU改了什么",
   "title": "卷积后，为什么接ReLU？",
   "duration": "7分钟",
   "html": "<p class=\"ml-lead\">卷积先得到原始响应z，再逐个数经过ReLU。正数保留，负数改为0；行列和通道数量都不变。</p><div class=\"ml-math\" data-tex=\"a_{k,r,c}=\\max(0,z_{k,r,c}),\\qquad -3\\mapsto0,\\quad0\\mapsto0,\\quad6\\mapsto6\"></div><div id=\"nnn11ReluVisual\"></div><p><b>点击左边任意一个格子</b>，右边会标出相同位置，并列出具体代入。默认选中一个负响应，便于看清变化。切换通道时，两图仍来自同一张输入。</p><h3>为什么要加这一层？</h3><p>卷积也是加权求和加偏置。若连续的线性/仿射层之间没有非线性，组合后仍可写成一次线性/仿射变换。ReLU在0处改变规则，让网络能表达不同区间的不同关系；这一点接上第2课。</p><p>负响应变0是ReLU的计算规则，<b>不能据此说负响应总是没有信息</b>。是否使用ReLU、使用什么激活，取决于网络设计。ReLU本身没有要学习的权重，也不把响应变成概率。</p>"
  },
  {
   "short": "池化留了什么",
   "title": "每四格留一个：池化怎样缩小特征图？",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">2×2最大池化：每次看四格，留下最大的那个数。本课步长为2，相邻窗口不重叠，并且每个通道分别计算。</p><div class=\"ml-math\" data-tex=\"P_{k,r,c}=\\max_{i,j\\in\\{0,1\\}}A_{k,2r+i,2c+j}\"></div><p>A是ReLU后的特征图，P是池化结果，k表示通道。输出位置r、c从0开始；窗口从输入的2r行、2c列开始，i、j各取0或1，所以恰好包含四格。</p><div id=\"nnn11PoolVisual\"></div><p>默认竖线的第1个通道中，上方中间窗口是[[4,0],[6,0]]，取最大值得6。点右边任意输出格，左边会圈出对应四格；点“下一个区域”或自动演示，可逐个查看。</p><div class=\"ml-math\" data-tex=\"H_{\\rm out}=\\left\\lfloor\\frac{6-2}{2}\\right\\rfloor+1=3,\\qquad6\\times6\\times2\\ \\longrightarrow\\ 3\\times3\\times2\"></div><p>横向有3个窗口，纵向也有3个，所以<b>每张6×6变成3×3，两张仍是两张</b>。72个数缩成18个数；被舍弃的数值，以及最大值在四格中的精确位置，没有单独记录。只看池化输出，通常不能完整还原原图。</p><p>最大池化只有“取最大值”的规则，没有需要训练的权重。小幅移动后，只要同一池化区域的最大响应仍相同，输出就可能不变；但跨过区域边界、遇到图片边缘等情况，结果可能改变。<b>它不保证任意平移都识别正确。</b></p><details class=\"nnn11-derivation\"><summary>四格里有两个最大值，会怎样？</summary><p>输出仍然是那个最大数，前向计算没有歧义。配图会同时标出并列最大值。若训练时要把梯度传回，具体实现还要约定把梯度传给哪个位置；这与本课只计算最大值是两回事。</p></details>"
  },
  {
   "short": "接成完整网络",
   "title": "这些线索，怎样变成分类结果？",
   "duration": "13分钟",
   "html": "<p class=\"ml-lead\">把刚才的计算串起来，一层层走到最后。先点“走到下一层”，也可以自动演示；只有走到分数和概率层，配图才显示相应结果。</p><div id=\"nnn11PipelineVisual\"></div><h3>展平：只换排列，不再删数</h3><p>两张3×3池化图共有18个数。先把第1通道按行排列，再排第2通道，得到a₁～a₁₈。<b>池化减少数值，展平只改变排列方式。</b>点击配图中的a编号，可以回查来自哪个通道的哪一格。</p><h3>分类层：每个类别有自己的一组权重</h3><div class=\"ml-math\" data-tex=\"s_k=\\sum_{j=1}^{18}w_{k,j}a_j+b_k\"></div><p>sₖ是某类别的分数，wₖ,ⱼ是“这个线索对这个类别”的权重，bₖ是偏置。相同的18个输入，分别算竖线、横线、十字三个分数。局部响应高，不等于某类别的分数一定最高。</p><details class=\"nnn11-derivation\"><summary>展开本课分类层参数：为什么选这些数？</summary><p>为方便手算，人为让竖线类只累计第1通道，横线类只累计第2通道；十字类累计两者，再减1.2。系数0.1用于把分数缩小到容易阅读的范围，−1.2用于提高“两种线索都较强”时十字类的相对分数。它们是教学设置，不是由数据训练或公式唯一求出的最优数。</p><p>记V为第1通道9个数之和，H为第2通道9个数之和：s竖=0.1V，s横=0.1H，s十=0.1V+0.1H−1.2。每个权重仍独立占一个参数，只是本例手动设成相同值或0，没有另外设置权重共享。</p><p>默认竖线图V=18、H=4，因此三个分数依次是1.8、0.4、1.0。完整18项乘积可以在配图的“展开当前类别的18项计算”里查看。</p></details><h3>Softmax：把三个分数转成总和为1的数</h3><p>分数可能有负数，也不一定总和为1。先对每个分数取指数，得到正数；再各自除以指数的总和：</p><div class=\"ml-math\" data-tex=\"p_k=\\frac{e^{s_k}}{e^{s_1}+e^{s_2}+e^{s_3}},\\qquad\\sum_{k=1}^{3}p_k=1\"></div><p>e约为2.718。指数随分数增大而增大，所以分数最高的类别，概率也最高。以默认分数为例：e¹·⁸≈6.050，e⁰·⁴≈1.492，e¹≈2.718，总和约10.260，分别相除得到约58.96%、14.54%、26.49%。这是当前参数算出的<b>模型概率，不是已经验证的正确率</b>；未经训练和检验，不能据此说模型可靠。</p><details class=\"nnn11-derivation\"><summary>代码为什么先减去最大分数？</summary><div class=\"ml-math\" data-tex=\"\\frac{e^{s_k-m}}{\\sum_j e^{s_j-m}}=\\frac{e^{-m}e^{s_k}}{e^{-m}\\sum_j e^{s_j}}=\\frac{e^{s_k}}{\\sum_j e^{s_j}}\"></div><p>m取三个分数的最大值。分子分母同乘e⁻ᵐ，结果不变，但最大的指数变成e⁰=1，可以避免很大的分数使指数溢出。配图和Python都这样实际计算。</p></details><h3>整条网络，一共有多少参数？</h3><table class=\"ml-table\"><thead><tr><th>部分</th><th>计算</th><th>参数数</th></tr></thead><tbody><tr><th>卷积层：2个核</th><td>2×(3×3+1)</td><td>20</td></tr><tr><th>ReLU、池化、展平</th><td>固定计算规则</td><td>0</td></tr><tr><th>分类层：18→3</th><td>3×(18+1)</td><td>57</td></tr><tr><th>Softmax</th><td>指数与归一化</td><td>0</td></tr><tr><th>合计</th><td>20+57</td><td>77</td></tr></tbody></table><p>卷积层每核9权重加1偏置；分类层每类18权重加1偏置。权重当前为0也占参数。本课使用人为参数看懂前向过程；训练时两层参数都可以被损失与反向传播调整。</p>"
  },
  {
   "short": "短代码与解释",
   "title": "用短代码走一遍，再自己解释",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">主线三格共25行：卷积后做ReLU与池化→展平算分数→Softmax。图片、示例参数和卷积函数已完整提供，默认折叠，运行①时会先自动准备，不依赖前课变量。</p><details class=\"nnn11-derivation\" id=\"nnn11Helper\"><summary>展开图片、完整参数与卷积函数（运行①时自动准备）</summary><div data-nnn11-code-slot=\"functions\"></div></details><div id=\"nnn11PythonControls\"></div><div data-nnn11-code-slot=\"data\"></div><div data-nnn11-code-slot=\"scores\"></div><div data-nnn11-code-slot=\"probability\"></div><p>动画和Python分别计算，修改配图不会改写代码。默认代码用竖线图，可把pattern改为\"horizontal\"或\"cross\"，重新运行主线；三者与配图中的同名图案一致。这里运行完整前向过程，<b>没有训练，也没有准确率测试</b>。客户端无需安装Python，所需资源随本站与便携版提供。</p><details class=\"nnn11-derivation\"><summary>代码里的切片、ravel和矩阵乘法是什么意思？</summary><p>feature[r:r+2,c:c+2]取2×2区域，max()取四格最大值。range(0,6,2)依次取0、2、4；每个通道生成一张3×3池化图。ravel()按当前数组的顺序展平，本例先第1通道、再第2通道，各自逐行排列。weights @ features为三个类别分别计算18项乘积和，+biases再加各自偏置。</p></details><div id=\"nnn11Reflection\"></div><section class=\"ml-finish\"><h3>带走讲义和你的回答</h3><p>先保存说明，再下载TXT交给老师。TXT只含学生信息、题目和已保存回答；Notebook含讲义公式、完整函数、示例参数、代码实际输出和配图快照。菜单往返保留，刷新清空，请及时下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-nnn11-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-nnn11-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "cells": [
  {
   "id": "functions",
   "chapter": 4,
   "title": "准备图片、示例参数和卷积函数",
   "requires": [],
   "task": "主线自动先运行本格，想看全部实现可展开。",
   "explain": "所有参数均由人设置。两个卷积偏置0；分类层3×18个权重及3个偏置，不需要先运行第10课。",
   "code": "import numpy as np\ndef make_image(pattern):\n    if pattern not in (\"vertical\", \"horizontal\", \"cross\"):\n        raise ValueError(\"图案应为vertical、horizontal或cross\")\n    image = np.zeros((8, 8))\n    if pattern != \"horizontal\": image[1:7, 3] = 1\n    if pattern != \"vertical\": image[3, 1:7] = 1\n    return image\nkernels = np.array([[[-1,2,-1]]*3,\n                    [[-1,-1,-1],[2,2,2],[-1,-1,-1]]])\nconv_biases = np.zeros(2)\ndef convolve(image, kernel, bias):\n    output = np.zeros((6, 6))\n    for row in range(6):\n        for col in range(6):\n            patch = image[row:row+3, col:col+3]\n            output[row,col] = (patch*kernel).sum() + bias\n    return output\nweights = np.array([[0.1]*9+[0.0]*9,\n                    [0.0]*9+[0.1]*9, [0.1]*18])\nbiases = np.array([0.0, 0.0, -1.2])\nnames = np.array([\"竖线\", \"横线\", \"十字\"])\nnp.set_printoptions(precision=4, suppress=True)"
  },
  {
   "id": "data",
   "chapter": 4,
   "title": "① 两个通道，分别做ReLU和最大池化",
   "requires": [
    "functions"
   ],
   "task": "先保持vertical，核对两张3×3池化图；再可以换horizontal或cross。",
   "explain": "不翻转核；ReLU不改尺寸；2×2池化步长2。pooled是2×3×3数组。",
   "code": "pattern = \"vertical\"\nimage = make_image(pattern)\nraw = np.array([convolve(image, k, b) for k, b in zip(kernels, conv_biases)])\nactive = np.maximum(0, raw)\npooled = []\nfor feature in active:\n    small = [[feature[r:r+2, c:c+2].max() for c in range(0,6,2)]\n             for r in range(0,6,2)]\n    pooled.append(small)\npooled = np.array(pooled)\nprint(\"卷积 / ReLU / 池化尺寸：\", raw.shape, active.shape, pooled.shape)\nprint(\"两张池化图：\\n\", pooled)"
  },
  {
   "id": "scores",
   "chapter": 4,
   "title": "② 展平18个数，计算三个分数",
   "requires": [
    "data"
   ],
   "task": "对照配图中的a₁～a₁₈和默认分数1.8、0.4、1.0。",
   "explain": "ravel保持数值，仅按通道、行、列顺序排列；每类单独一组权重。",
   "code": "features = pooled.ravel()\nscores = weights @ features + biases\nprint(\"18个线索：\", features)\nprint(\"竖线 / 横线 / 十字分数：\", scores)\nprint(\"卷积参数 / 分类参数：\", kernels.size+conv_biases.size, weights.size+biases.size)"
  },
  {
   "id": "probability",
   "chapter": 4,
   "title": "③ Softmax转为概率，核对总和",
   "requires": [
    "scores"
   ],
   "task": "核对默认约58.96%、14.54%、26.49%；比较三种图案，不能把三次演示当准确率评测。",
   "explain": "减最大分数保证计算稳定；这不改变Softmax结果。本课无训练，无可靠性结论。",
   "code": "shifted = scores - scores.max()\nexp_scores = np.exp(shifted)\nprobabilities = exp_scores / exp_scores.sum()\nfor name, probability in zip(names, probabilities):\n    print(name, f\"{probability:.2%}\")\nprint(\"概率总和：\", probabilities.sum())\nprint(\"当前预测：\", names[probabilities.argmax()])\nprint(\"参数共77个；人为示例，尚未训练或检验。\")"
  }
 ],
 "reflection": {
  "question": "第1题 · 池化留了什么：一个ReLU后的区域为[[4,0],[6,0]]，2×2最大池化后是什么？若把6移到同一区域的另一个格子，输出一定改变吗？说明池化保留了什么、丢掉了什么，以及为什么不能保证任意移动都不影响识别。",
  "application": "第2题 · 尺寸与参数：8×8灰度图经过2个3×3卷积核（步长1、不补零）、ReLU、2×2池化（步长2），各层尺寸是什么？展平为什么有18个数？与池化相比，展平改变了什么？解释本课20+57=77个参数的来源。",
  "reason": "第3题 · 响应、分数与概率：某图池化后两通道之和V=10、H=10，按本课人为设置s竖=0.1V、s横=0.1H、s十=0.1V+0.1H−1.2，计算三个分数，判断Softmax后哪类概率最高，是否有并列？局部响应6为什么不能直接当概率，当前示例的输出又为什么不能当作模型已可靠的证据？"
 },
 "reference": {
  "input_shape": [
   8,
   8
  ],
  "conv_shape": [
   2,
   6,
   6
  ],
  "pool_shape": [
   2,
   3,
   3
  ],
  "features": 18,
  "parameters": 77,
  "conv_parameters": 20,
  "classifier_parameters": 57,
  "main_lines": 25,
  "helper_lines": 23,
  "manual_parameters": true,
  "training": false
 }
}));
