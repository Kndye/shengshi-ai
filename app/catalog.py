from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CHECKPOINTS = ROOT / 'checkpoints'

TASKS = {
    'detect': {'name': '目标检测', 'subtitle': '找到每一个目标', 'model': 'COCO Detector', 'files': ['cocodetect.onnx'], 'hint': '可识别人、猫、狗、车辆等 80 类常见物体。试试包含多个物体的照片。', 'sample': 'street.jpg'},
    'pose': {'name': '姿态检测', 'subtitle': '读懂身体的语言', 'model': 'RTMPose · Body', 'files': ['cocodetect.onnx', 'body17.onnx'], 'hint': '请让人物全身尽量出现在画面中，避免遮挡身体关节。', 'sample': 'street.jpg'},
    'gesture': {'name': '手势识别', 'subtitle': '让指尖表达想法', 'model': 'RTMPose · Hand 21', 'files': ['hand21.onnx'], 'hint': '将一只手放在画面中央并占据大部分画面。支持张开手掌、握拳、点赞、比耶等简单手势。', 'sample': 'hand.jpg'},
    'face': {'name': '面部关键点', 'subtitle': '发现面孔的细节', 'model': 'RTMPose · Face 106', 'files': ['face106.onnx', '../assets/haarcascade_frontalface_default.xml'], 'hint': '使用正面、光线充足的人像。面部检测后标注五官与轮廓关键点。', 'sample': 'face.jpg'},
    'digits': {'name': '手写数字', 'subtitle': '读出你写的数字', 'model': 'DigitNet · MNIST', 'files': ['digits.onnx'], 'hint': '识别单个 0–9 数字。可以上传白纸黑字照片，也可以直接在画板上书写。', 'sample': 'digit.jpg'},
    'doodle': {'name': '涂鸦识别', 'subtitle': '你来画，AI 来猜', 'model': 'DoodleNet · 345 类简笔画', 'category': '视觉智能', 'files': ['doodle.onnx', 'doodle_labels.json'], 'hint': '画一个简单物品，例如太阳、苹果、雨伞、房子或自行车。支持345类简笔画，画大一些、线条清楚，一次只画一个。结果是模型的猜测，也可能猜错。'},
    'ocr': {'name': '文字识别 OCR', 'subtitle': '让图片中的文字开口说话', 'model': 'RapidOCR · PP-OCRv4 Mobile', 'files': [], 'kind': 'lab', 'category': '视觉智能', 'hint': '上传含有清晰印刷体或手机截图的图片，提取中文、英文和数字。'},
    'qr': {'name': '二维码识别', 'subtitle': '扫一扫，发现隐藏信息', 'model': 'OpenCV QR Detector', 'files': [], 'kind': 'lab', 'category': '视觉智能', 'hint': '上传二维码或条形码图片，识别其中的网址、文字或编号。'},
    'palette': {'name': '图片色彩实验室', 'subtitle': '提取一张图的颜色', 'model': 'Local Color K-Means', 'files': [], 'kind': 'lab', 'category': '视觉智能', 'hint': '上传图片，提取主色、互补色和一组可用于设计的配色。'},
    'image_search': {'name':'图片相似搜索','subtitle':'用一张图，找到相似的物品','model':'DINOv2 Small · CPU','category':'视觉智能','kind':'retrieval','files':['workshop_dinov2_features.onnx'],'hint':'建立图片库，或引用已有图片数据集；上传或拍摄图片，查找相似图片并排对照。相似度不是识别正确率。'},
    'meme': {'name': '成为表情包', 'subtitle': '让贴纸跟着你的表情走', 'model': 'RTMPose · Face 106', 'category': '视觉智能', 'kind': 'camera', 'files': ['face106.onnx', '../assets/haarcascade_frontalface_default.xml'], 'hint': '开启摄像头，选择贴纸，给自己的表情加点创意。单人正面入镜，照片由你点击保存。'},
    'surf': {'name': '体感冲浪', 'subtitle': '用身体乘风破浪', 'model': '人体位置追踪 · CPU', 'files': ['cocodetect.onnx'], 'kind': 'game', 'hint': '开启摄像头，左右移动身体控制冲浪方向。躲开礁石，收集贝壳，挑战更远的距离。'},
    'poetry': {'name': 'AI 诗词助手', 'subtitle': '选一种诗体，为你的主题写诗', 'model': 'Qwen2.5-1.5B · CPU', 'files': ['qwen2.5-1.5b-instruct-q4_k_m.gguf'], 'kind': 'lab', 'category': '自然语言', 'hint': '输入主题，选择五言或七言绝句、律诗，由本机 Qwen 1.5B 生成。'},
    'chat': {'name': '简易聊天机器人', 'subtitle': '和一个温和的本地伙伴聊聊', 'model': 'Qwen2.5-1.5B · CPU', 'files': ['qwen2.5-1.5b-instruct-q4_k_m.gguf'], 'kind': 'lab', 'category': '自然语言', 'hint': '使用本机 Qwen 1.5B 量化模型对话，不联网；首次使用会加载约 1.1GB 模型。'},
    'summary': {'name': '文章摘要与关键词', 'subtitle': '把长文变成重点', 'model': 'Qwen2.5-1.5B · CPU', 'files': ['qwen2.5-1.5b-instruct-q4_k_m.gguf'], 'kind': 'lab', 'category': '自然语言', 'hint': '使用本机 Qwen 1.5B 量化模型提炼摘要和关键词，适合短文与学习笔记。'},
    'translation': {'name': '机器翻译', 'subtitle': '让中文和英文互相读懂', 'model': 'Qwen2.5-1.5B · CPU', 'files': ['qwen2.5-1.5b-instruct-q4_k_m.gguf'], 'kind': 'lab', 'category': '自然语言', 'hint': '输入一段短文，选择中译英、英译中或自动判断，使用本机Qwen模型离线翻译，无需下载新模型。'},
    'semantic_similarity': {'name':'文本相似度比较','subtitle':'比较两段文字，看看意思有多接近','model':'BGE-small-zh-v1.5 · CPU','kind':'semantic','category':'自然语言','files':['workshop_bge_small_zh/model.onnx','workshop_bge_small_zh/tokenizer.json'],'hint':'输入两段短文本，点击比较，查看本机BGE模型计算的相似度。得分不代表意思完全相同。'},
    'stt': {'name': '语音转文字', 'subtitle': '开口说，让文字出现', 'model': 'Browser Speech API', 'files': [], 'kind': 'lab', 'category': '语音智能', 'hint': '使用浏览器本机语音识别。中文 Chrome/Edge 通常支持，首次使用需要麦克风权限。'},
    'tts': {'name': '文字转语音', 'subtitle': '让文字拥有声音', 'model': 'Browser Speech Synthesis', 'files': [], 'kind': 'lab', 'category': '语音智能', 'hint': '使用 Windows 和浏览器已安装的声音朗读文字，不需要下载大模型。'},
    'voice_assistant': {'name':'语音指令助手','subtitle':'说一句话，把小事交给我','model':'SenseVoiceSmall int8 · CPU','kind':'assistant','category':'语音智能','files':['voice_assistant/model.int8.onnx','voice_assistant/tokens.txt','speaker/silero_vad.onnx'],'hint':'本地语音识别，执行本站导航、倒计时、口算和记事；识别文字可修改后执行，也可直接打字。'},
    'speaker': {'name':'声纹识别','subtitle':'登记声纹，再认出你的声音','model':'CAMPPlus 中文声纹 · CPU','kind':'audio','category':'语音智能','files':['speaker/3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx','speaker/silero_vad.onnx'],'hint':'登记一段讲话，再用新录音比对是不是同一个人。声纹临时保存于网站内存，原始录音不落盘。'},
    'voice_dino': {'name': '声控小恐龙', 'subtitle': '说声跳，开启冒险', 'model': 'Zipformer 中文口令 · CPU', 'kind': 'game', 'category': '语音智能', 'files': ['voice_commands/' + name for name in ['encoder-epoch-12-avg-2-chunk-16-left-64.int8.onnx','decoder-epoch-12-avg-2-chunk-16-left-64.onnx','joiner-epoch-12-avg-2-chunk-16-left-64.int8.onnx','tokens.txt','commands.txt']], 'hint': '开启麦克风，说“跳”跳跃，说“蹲”下蹲。口令本机离线识别，也可用键盘试玩。'},
    'neural_playground': {'name':'神经网络试验场','subtitle':'搭建网络，看见它如何学习','model':'Browser Tiny Neural Network · CPU','kind':'neural','category':'神经网络与生成','files':[],'hint':'选择数据、调整隐藏层和学习率，观察神经网络怎样学会分开不同颜色的点。训练完全在浏览器本机进行。'},
    'neural_connections': {'name':'神经网络连接参数','subtitle':'亲手调权重，点亮一盏灯','model':'浏览器本机计算 · 手动调参','kind':'neural','category':'神经网络与生成','files':[],'hint':'用两个开关完成 AND、OR、XOR 挑战，调整连接权重与偏置，单步观察加权求和和激活。'},
    'mnist_playground': {'name':'数字识别','subtitle':'15盏灯，教AI认数字','model':'浏览器本机训练 · 15→8→10','kind':'neural','category':'神经网络与生成','files':[],'hint':'用3列5行点阵表示0到9，调整小网络参数，比较训练样本和新图案的结果。这是教学点阵数据，不是MNIST手写图片。'},
    'cnn': {'name':'卷积神经网络','subtitle':'小窗口找线索，亲手训练图案侦探','model':'浏览器本机训练 · 8×8小CNN','kind':'neural','category':'神经网络与生成','files':[],'hint':'五步学习局部卷积、共享权重、ReLU、最大池化与真实小CNN训练；比较中央样本和多位置样本，观察移动和干扰下的分类。'},
    'rnn': {'name':'循环神经网络','subtitle':'记住指令，让机器人学会等待','model':'浏览器本机训练 · 3→RNN→2','kind':'neural','category':'神经网络与生成','files':[],'implemented':True,'hint':'指挥快递机器人，逐步观察隐藏状态、时间展开与共享权重；真实训练小RNN，测试新顺序和更长等待。'},
    'autoencoder': {'name':'自编码器','subtitle':'压缩、去噪与数字插值','model':'浏览器本机训练 · 可比较1/2/4/8维瓶颈','kind':'neural','category':'神经网络与生成','files':[],'hint':'四个实验：压缩还原、瓶颈比较、受损数字修复、二维编码插值。真实训练与解码全部在当前浏览器完成。'},
    'gan': {'name':'生成对抗网络','subtitle':'两个网络的博弈','model':'浏览器本机训练 · 5×5点阵','kind':'neural','category':'神经网络与生成','files':[],'implemented':True,'hint':'让生成器从随机数创作5×5点阵，判别器判断真假；通过交替训练观察相似度与多样性。'},
    'diffusion': {'name':'扩散生成','subtitle':'从噪声恢复图案','model':'浏览器本机训练 · 5×5点阵','kind':'neural','category':'神经网络与生成','files':[],'implemented':True,'hint':'先亲手加噪，再训练小型去噪网络，观察它从全新噪声逐步恢复点阵。'},
    'linear_regression': {'name':'线性回归','subtitle':'用一条直线发现数据规律','model':'浏览器本机计算 · 2个参数','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'小车位置预测员：观察数据，手调速度与起点，用真实梯度下降学习，再测试新数据。'},
    'polynomial_regression': {'name':'多项式回归','subtitle':'用曲线拟合弯曲的规律','model':'浏览器本机训练 · 1/2/3/5次多项式','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'看点猜高度，亲手调曲线，选择次数真实训练，用固定新数据公平比较。'},
    'fitting': {'name':'过拟合与欠拟合','subtitle':'训练得好，遇到新数据也好吗','model':'浏览器本机训练 · 模型与新数据','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'比较训练与验证误差，简化模型、增加样本、体验正则化，再完成独立试卷挑战。'},
    'logistic_regression': {'name':'逻辑回归','subtitle':'从预测概率到分类边界','model':'浏览器本机训练 · 3个参数','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'AI水果分拣员：调权重看概率，用交叉熵真实训练，再改变门槛、验证与独立测试，挑战直线分类的局限。'},
    'knn': {'name':'KNN分类','subtitle':'看看邻居属于哪一类','model':'浏览器本机计算 · 距离与近邻投票','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'问问最近的邻居：先猜类别，点击找邻居后查看投票；调整K、距离与特征尺度，编辑样本观察判断变化。'},
    'svm': {'name':'支持向量机分类','subtitle':'寻找分开两类的宽阔间隔','model':'浏览器本机计算 · 最大间隔与核方法','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'亲手画安全通道，移动支持向量，比较C与铰链损失，再体验RBF核、验证与独立测试。真实求解小型SVM。'},
    'decision_tree': {'name':'决策树分类','subtitle':'通过一个个问题作出判断','model':'浏览器本机计算 · Gini与信息增益','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'AI侦探：比较条件问题、Gini不纯度和信息增益，逐层长树，调整深度并沿路径判断新水果。'},
    'random_forest': {'name':'随机森林分类','subtitle':'让多棵决策树一起投票','model':'浏览器本机训练 · 抽样与多树投票','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'先猜再看投票，观察有放回抽样与节点随机特征，调参数训练多棵树，用验证数据选模型，再独立验收。'},
    'naive_bayes': {'name':'朴素贝叶斯分类','subtitle':'根据消息线索更新类别概率','model':'浏览器本机统计 · 概率与消息线索','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'校园消息分拣员：先猜再打开线索，回查条件概率，比较平滑和重复证据，再用自己的消息统计训练。'},
    'kmeans': {'name':'K-Means聚类','subtitle':'没有标签，也能按距离分组','model':'浏览器本机计算 · 分组与移动中心','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'智能快递站选址：猜最近站点，交替分组与移动均值中心，比较K和不同站点初始位置对分组结果的影响。'},
    'data_preprocessing': {'name':'数据预处理','subtitle':'先检查数据，再比较处理效果','model':'浏览器本机计算 · 数据检查与变换','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'校园数据小侦探：找缺失与异常，比较填补和核查处理，再用单位变换观察特征缩放。先分数据，只用训练数据计算处理规则。'},
    'pca': {'name':'PCA降维','subtitle':'旋转方向，给数据拍影子','model':'浏览器本机计算 · 二维与三维投影','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'亲手旋转投影线，观察方差与还原误差；再拖动三维点云，查看主成分平面与二维结果。'},
    'feature_engineering': {'name':'特征工程','subtitle':'给 AI 找线索，让规律更好学','model':'浏览器本机训练 · 选择与构造特征','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'选输入、造新特征，使用相同逻辑回归与固定验证数据，比较距离、乘积和原始坐标在不同任务上的效果。'},
    'classification_metrics': {'name':'混淆矩阵与分类指标','subtitle':'看清模型分对了什么、分错了什么','model':'浏览器本机计算 · 矩阵与评估指标','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'给消息分拣员打分：亲手归入四格，点亮指标分母，调门槛比较漏判与误判，再挑战95%准确率。'},
    'comprehensive_challenge': {'name':'综合挑战','subtitle':'自己设计、比较并验收模型','model':'浏览器本机计算 · 数据到独立验收','kind':'neural','category':'机器学习','files':[],'implemented':True,'hint':'AI模型设计师：观察数据、准备特征，比较逻辑回归/KNN/决策树的固定验证成绩，锁定一个方案，完成独立试卷与实验小结。'},
    'maze': {'name':'机器人走迷宫','subtitle':'在一次次试错中学会送达','model':'浏览器本机学习 · Q-learning','kind':'game','category':'强化学习','files':[],'implemented':True,'hint':'自己试玩、观察AI试错、设计地图和调整奖励，训练并测试真实Q-learning策略。无需下载模型，所有计算在当前浏览器进行。'},
    'balance': {'name':'AI保持平衡','subtitle':'让小车从试错中学会托住杆','model':'浏览器本机学习 · 小型神经网络','kind':'game','category':'强化学习','files':[],'implemented':True,'hint':'自己挑战、训练小网络、保存方案比较，再轻推杆测试恢复平衡。物理模拟和奖励学习都在当前浏览器进行。'},
    'traffic': {'name':'智能红绿灯','subtitle':'让路口少一些等待','model':'浏览器本机学习 · Q-learning','kind':'game','category':'强化学习','files':[],'implemented':True,'hint':'自己指挥路口、观察AI从等待成本中学习，再用相同新车流与固定红绿灯公平比较。无需下载模型。'},
}

COCO_ZH = ['人','自行车','汽车','摩托车','飞机','公交车','火车','卡车','船','交通灯','消防栓','停车标志','停车计时器','长椅','鸟','猫','狗','马','羊','牛','大象','熊','斑马','长颈鹿','背包','雨伞','手提包','领带','行李箱','飞盘','滑雪板','单板滑雪板','球','风筝','棒球棒','棒球手套','滑板','冲浪板','网球拍','瓶子','酒杯','杯子','叉子','刀','勺子','碗','香蕉','苹果','三明治','橙子','西兰花','胡萝卜','热狗','披萨','甜甜圈','蛋糕','椅子','沙发','盆栽','床','餐桌','马桶','电视','笔记本电脑','鼠标','遥控器','键盘','手机','微波炉','烤箱','烤面包机','水槽','冰箱','书','时钟','花瓶','剪刀','泰迪熊','吹风机','牙刷']

def catalog():
    return [{'id': key, **value, 'ready': bool(value.get('implemented', True)) and all((CHECKPOINTS / f).is_file() for f in value['files']),
             'size_mb': round(sum((CHECKPOINTS / f).stat().st_size for f in value['files'] if (CHECKPOINTS / f).is_file()) / 1024 ** 2, 1)}
            for key, value in TASKS.items()]
