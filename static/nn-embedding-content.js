'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNEmbeddingContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "number": 15,
 "title": "文字怎样变成向量？",
 "series": "神经网络与生成",
 "chapters": [
  {
   "short": "文字到编号",
   "title": "文字进入网络之前，要先做什么？",
   "duration": "7分钟",
   "html": "<p class=\"ml-lead\">前面的循环网络接收数字编码。那么一句文字要怎样变成可以计算的输入？先切成小单位，再查编号、查向量。</p><div id=\"nne15TokenVisual\"></div><p><b>词元（token）</b>是处理文字的小单位，可能是一个字、一个词，也可能是词的一部分，具体取决于分词器。上图为便于理解，把完整词作为词元，按空格切分已经分好的“篮球 足球”；这不是能自动处理任意中文句子的分词器。</p><table class=\"ml-table\"><thead><tr><th>本课词语</th><th>编号ID</th><th>编号说明</th></tr></thead><tbody><tr><th>篮球</th><td>0</td><td>第0号</td></tr><tr><th>足球</th><td>1</td><td>第1号</td></tr><tr><th>图书</th><td>2</td><td>第2号</td></tr><tr><th>教室</th><td>3</td><td>第3号</td></tr></tbody></table><p><b>编号只是查找身份，不是词义大小或相似程度。</b>足球1与图书2只差1，足球1与篮球0也差1，但不能据此判断两组词同样相似。重新给编号、同步调整向量表行序，表示的词义不需要发生改变。</p><p>真实词表还要处理词表里没有的词元，例如拆成更小单位或使用特殊未知词元。本课只使用四个已知词，不演示自动分词或未知词处理。</p>"
  },
  {
   "short": "编号查向量",
   "title": "一个编号，怎样查出一组数字？",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">向量可以先理解为一组有顺序的数。把每个词的一组数放在表格的一行，就得到嵌入矩阵E。</p><p>下面的坐标<b>全部由人设置，只是教学示例，没有从语料训练</b>。每词两个数方便在平面上画图；真实模型通常使用更多维，不能只凭这四个点推断真实语义关系。</p><div class=\"ml-math\" data-tex=\"E=\\begin{bmatrix}1&amp;0\\\\0.8&amp;0.6\\\\0&amp;1\\\\-0.6&amp;0.8\\end{bmatrix},\\qquad E\\in\\mathbb R^{4\\times2}\"></div><div id=\"nne15LookupVisual\"></div><p>点一个词或表格行，会标出编号、对应向量和独热编码；下节的词A同步选择它。编号从0开始，所以足球ID=1，查的是表中<b>第二行</b>：</p><div class=\"ml-math\" data-tex=\"E[1]=(0.8,\\ 0.6),\\qquad \\text{参数数量}=4\\times2=8\"></div><p>4是词表大小，2是向量维数，8个表项就是这个嵌入表的8个参数；编号和独热编码不是另外要学习的参数。查表得到的坐标可以是负数、零或正数，不是概率。</p><details class=\"nne15-derivation\"><summary>展开推导：独热编码乘矩阵，为什么等于取一行？</summary><p>足球的独热向量只有ID=1的位置为1，其余位置为0：</p><div class=\"ml-math\" data-tex=\"x_{\\text{足球}}=(0,1,0,0),\\qquad(1\\times4)(4\\times2)=(1\\times2)\"></div><div class=\"ml-math\" data-tex=\"x_{\\text{足球}}E=0(1,0)+1(0.8,0.6)+0(0,1)+0(-0.6,0.8)=(0.8,0.6)\"></div><p>矩阵乘法把各行按独热分量加权；除了选中的行乘1，其余行都乘0，所以相当于查表。真实程序通常直接按ID取行，<b>不必真的创建很大的独热数组</b>。独热编码四维，查表后的嵌入向量二维，不要把两者当成同一组数字。</p></details>"
  },
  {
   "short": "比较向量方向",
   "title": "两个词的向量，怎样比较？",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">本节使用余弦相似度：把两个向量画成从原点出发的箭头，比较它们的方向。方向越接近，余弦值越接近1。</p><div class=\"ml-math\" data-tex=\"\\operatorname{sim}(a,b)=\\cos\\theta=\\frac{a\\cdot b}{\\lVert a\\rVert\\lVert b\\rVert}\"></div><p>a·b表示对应分量相乘再相加，‖a‖和‖b‖是两个箭头的长度，θ是0°～180°之间的夹角。除以两个长度，可以去掉正比例缩放对点积大小的影响。</p><div id=\"nne15SimilarityVisual\"></div><p>默认词A是篮球(1,0)，词B是足球(0.8,0.6)。点积1×0.8+0×0.6=0.8，长度分别为1与√(0.8²+0.6²)=1，所以余弦为0.8、夹角约36.87°。把词B向量乘2，点积变成1.6，长度变成2，最后仍是1.6÷(1×2)=0.8。</p><p><b>这里的0.8不是“80%的概率”。</b>余弦在−1到1之间：同方向为1，垂直为0，反方向为−1；负值不能直接解释成反义词。本课篮球与教室算出负值，只是这张人为表的几何结果。</p><p>图中横纵轴只叫“第1、2个分量”，没有预先规定“运动程度”“学习程度”等语义。真实向量的一个分量也未必对应一个人能命名的特征。若向量全为0，长度为0、方向不存在，余弦不能按此式计算，程序应明确处理。</p><details class=\"nne15-derivation\"><summary>展开几何推导：点积与夹角为什么联系在一起？</summary><p>对于非零向量a、b，余弦定理给出两端点之间的距离平方；从分量展开同一距离平方，再让两式相等：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}\\lVert a-b\\rVert^2&amp;=\\lVert a\\rVert^2+\\lVert b\\rVert^2-2\\lVert a\\rVert\\lVert b\\rVert\\cos\\theta\\\\\\sum_i(a_i-b_i)^2&amp;=\\sum_i a_i^2+\\sum_i b_i^2-2\\sum_i a_ib_i\\end{aligned}\"></div><div class=\"ml-math\" data-tex=\"\\sum_i a_ib_i=\\lVert a\\rVert\\lVert b\\rVert\\cos\\theta\\ \\Longrightarrow\\ \\cos\\theta=\\frac{\\sum_i a_ib_i}{\\lVert a\\rVert\\lVert b\\rVert}\"></div><p>两边消去相同的长度平方项，再除以非零的两个长度，得到余弦公式。二维图帮我们看夹角，公式也能用于更多维。本课四个原始向量刚好长度为1，这是方便手算的设计，不是所有词向量的必然性质。</p></details>"
  },
  {
   "short": "向量怎样学习",
   "title": "这些向量，究竟怎样学出来？",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">嵌入表是模型参数的一部分。模型先查表得到向量，用它完成预测任务，再根据预测错误调整表中的数。</p><div class=\"nne15-learning-flow\"><span>文本与上下文</span><span>查嵌入向量</span><span>后续网络预测</span><span>损失与反向传播</span><span>更新嵌入表</span></div><p>例如在足够多的文本中，篮球、足球可能与“比赛、运动、课间”等词出现在相似上下文。预测上下文等训练任务产生梯度，让表示逐渐有助于完成任务。<b>相似上下文可能使表示具有共同特点，不保证任何两个词在所有模型中都很接近。</b></p><p>先用一个给定梯度看更新规则。篮球的向量e=(1,0)，梯度g=(0.2,−0.1)，学习率α=0.1：</p><div class=\"ml-math\" data-tex=\"e_{\\rm new}=e_{\\rm old}-\\alpha g=(1,0)-0.1(0.2,-0.1)=(0.98,0.01)\"></div><div id=\"nne15UpdateVisual\"></div><p><b>梯度(0.2,−0.1)是人为给定的演算条件</b>，这里没有定义语料任务或算出真实任务损失，不能说点移动后就“更懂语义”或性能变好。真实梯度来自后续网络的损失与反向传播；若同一个词多次被查到，它收到的梯度贡献要汇总。此例只示范篮球一行，其他三行不变。</p><h3>同一个词，在不同句子里查到的向量一样吗？</h3><div class=\"nne15-context\"><p>“我在<b>教室</b>看书。” → 查ID 3 → (−0.6, 0.8)</p><p>“请打扫<b>教室</b>。” → 查ID 3 → (−0.6, 0.8)</p></div><p>在同一套固定的普通嵌入表中，教室都先查到同一向量。<b>查表向量还不是已经结合整句上下文的最终表示。</b>RNN或后面的注意力网络可以继续根据其他词更新表示；同一个词在不同句子里的上下文表示就可能不同。</p>"
  },
  {
   "short": "短代码与解释",
   "title": "用短代码核对，再自己解释",
   "duration": "7分钟",
   "html": "<p class=\"ml-lead\">三格短Python共22行：按ID查向量→计算点积、长度与余弦→按给定梯度更新一行。完整词表和矩阵都在第一格，不需要先运行前面的课。</p><div id=\"nne15PythonControls\"></div><div data-nne15-code-slot=\"data\"></div><div data-nne15-code-slot=\"cosine\"></div><div data-nne15-code-slot=\"update\"></div><p>矩阵每行对应一个词，E[word_id]是查行；a @ b是两个一维向量的点积，np.linalg.norm求长度。程序先检查长度是否为0，再计算余弦。第三格使用copy()复制表，保留原表方便对照；每次运行第三格都从原表重新计算，不会悄悄累积多次更新。</p><p>配图与Python独立，改变词语或学习率选择不会改写代码；代码输出只显示真实运行结果。全部运行资源随网站与便携版本地提供，客户端无需安装Python。本课所有坐标和梯度是教学设置，不训练真实语料模型，也不调用外部模型。</p><div id=\"nne15Reflection\"></div><section class=\"ml-finish\"><h3>带走讲义和你的回答</h3><p>三题独立作答，先保存，再下载TXT交给老师。TXT只有身份、题目和已保存回答；Notebook包含完整讲义公式、代码实际输出和配图状态。菜单往返保留，刷新清空，请及时下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-nne15-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-nne15-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 建立词表与嵌入矩阵，按编号查向量",
   "requires": [],
   "task": "先查足球，再把word_id改为0、2或3，对照嵌入表。",
   "explain": "人为示例矩阵4行2列，共8参数；编号从0开始，ID1是第二行。没有真实中文自动分词。",
   "code": "import numpy as np\nwords = [\"篮球\", \"足球\", \"图书\", \"教室\"]\nE = np.array([[1., 0.], [0.8, 0.6], [0., 1.], [-0.6, 0.8]])\nword_id = 1\none_hot = np.eye(len(words))[word_id]\nprint(words[word_id], \"查表：\", E[word_id])\nprint(\"独热乘矩阵：\", one_hot @ E)\nprint(\"矩阵形状与参数数：\", E.shape, E.size)"
  },
  {
   "id": "cosine",
   "chapter": 4,
   "title": "② 比较篮球与足球的方向",
   "requires": [
    "data"
   ],
   "task": "核对余弦0.8；把b改为2*E[1]再比较，或改成E[2]、E[3]。",
   "explain": "相似度不是概率；若任一向量全零，方向未定义，避免除0。",
   "code": "a, b = E[0], E[1]\ndot = a @ b\nlength_a, length_b = np.linalg.norm(a), np.linalg.norm(b)\nprint(\"点积与长度：\", dot, length_a, length_b)\nif length_a == 0 or length_b == 0:\n    print(\"零向量没有方向，余弦未定义。\")\nelse:\n    print(\"余弦相似度：\", dot/(length_a*length_b))"
  },
  {
   "id": "update",
   "chapter": 4,
   "title": "③ 按给定梯度更新篮球这一行",
   "requires": [
    "data",
    "cosine"
   ],
   "task": "核对(0.98,0.01)；改alpha为0或0.5，观察变化，不代表效果比较。",
   "explain": "梯度人为给定，非语料训练计算。updated是独立副本，其他行与原表E保持不变。",
   "code": "gradient, alpha = np.array([0.2, -0.1]), 0.1\nupdated = E.copy()\nupdated[0] = E[0] - alpha*gradient\nprint(\"篮球旧值 / 新值：\", E[0], updated[0])\nprint(\"其他三行保持不变：\", np.array_equal(E[1:], updated[1:]))\nprint(\"给定梯度演算，不是实际语料训练。\")"
  }
 ],
 "reflection": {
  "question": "第1题 · 编号与查表：为什么不能用词语的ID差判断语义相似度？足球的ID=1在E中取哪一行、得到什么向量？写出它的独热编码，并说明独热编码乘E为什么等于查出这一行。4个词、每词2个数，有几个嵌入参数？",
  "application": "第2题 · 方向与相似度：用篮球a=(1,0)、足球b=(0.8,0.6)，写出点积、两向量长度与余弦的计算。如果把b乘2，点积和长度怎样变、余弦是否变？相似度0.8能否理解为80%概率，负相似度又能否直接理解为反义词？",
  "reason": "第3题 · 学习与上下文：e旧=(1,0)、给定梯度g=(0.2,−0.1)、学习率0.1，更新后向量是多少？这能不能证明语义表示变好了，实际任务梯度从哪里来？同一套普通嵌入表里，“教室”在不同句子中查到的初始向量是否相同，为什么还需要后续网络？"
 },
 "reference": {
  "words": [
   "篮球",
   "足球",
   "图书",
   "教室"
  ],
  "matrix": [
   [
    1,
    0
   ],
   [
    0.8,
    0.6
   ],
   [
    0,
    1
   ],
   [
    -0.6,
    0.8
   ]
  ],
  "parameter_count": 8,
  "manual_coordinates": true,
  "gradient": [
   0.2,
   -0.1
  ],
  "learning_rates": [
   0,
   0.1,
   0.5
  ],
  "main_lines": 22,
  "training": false,
  "tokenization": "already segmented words split on spaces; not general Chinese tokenizer",
  "axes": "第1个分量/第2个分量，无预设语义"
 }
}));
