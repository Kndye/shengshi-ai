'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.MLMetricsContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 准备同一批标签与评分",
   "requires": [],
   "task": "运行，核对10条广告、90条通知。",
   "explain": "ad是10条广告的给定评分。notice前10项是评分较高的通知；其余80项在0.02～0.14间重复（resize把这13个数循环填满80个）。r_把数组接起来。代码按广告、通知分组排列，与第一节原编号表顺序不同，但每条标签与评分仍配对，统计结果相同；这里没有训练模型。",
   "code": "import numpy as np\nfrom sklearn.metrics import confusion_matrix, accuracy_score, precision_score, recall_score, f1_score\nad = np.array([.95, .9, .85, .8, .75, .7, .65, .55, .4, .2])\nnotice = np.r_[[.9, .8, .6, .5, .4, .35, .3, .25, .2, .15], np.resize(np.arange(2, 15) / 100, 80)]\np = np.r_[ad, notice]\ny = np.r_[np.ones(10), np.zeros(90)].astype(int)\nprint(\"全部 / 广告 / 通知：\", len(y), int((y == 1).sum()), int((y == 0).sum()))"
  },
  {
   "id": "counts",
   "chapter": 4,
   "title": "② 按门槛判断，再数四格",
   "requires": [
    "data"
   ],
   "task": "先运行threshold=.5；改成.7或1.0后，重跑②③，核对分母怎样变化。",
   "explain": "p>=threshold得到预测标签。confusion_matrix以真实类别为行、预测为列；labels=[1,0]指定广告在上、拦截在左，与正文一致。ravel按行展开，所以赋值顺序是tp、fn、fp、tn。",
   "code": "threshold = .5\nif not np.isfinite(threshold) or not 0 <= threshold <= 1:\n    raise ValueError(\"门槛需在0到1之间\")\nprediction = (p >= threshold).astype(int)\ncm = confusion_matrix(y, prediction, labels=[1, 0])\ntp, fn, fp, tn = cm.ravel()\nprint(\"行：广告、通知；列：拦截、放行：\\n\", cm)\nprint(\"全部放行的准确率：\", f\"{np.mean(y == 0):.1%}\")"
  },
  {
   "id": "metrics",
   "chapter": 4,
   "title": "③ 先手算，再和工具核对",
   "requires": [
    "counts"
   ],
   "task": "运行，核对准确率、精确率、召回率、F1。None表示分母为0，不能计算。",
   "explain": "每个分式与正文相同；if...else None处理分母为0。工具zero_division=0本来会把无法计算记为0，下面按同一分母条件保留None，避免把约定误当数学结果。输出顺序始终为准确率、精确率、召回率、F1。",
   "code": "accuracy = (tp + tn) / len(y)\nprecision = tp / (tp + fp) if tp + fp else None\nrecall = tp / (tp + fn) if tp + fn else None\nf1 = 2 * tp / (2 * tp + fp + fn) if 2 * tp + fp + fn else None\nprint(\"手算（准确率 / 精确率 / 召回率 / F1）：\", accuracy, precision, recall, f1)\nprint(\"工具：\", accuracy_score(y, prediction),\n      precision_score(y, prediction, zero_division=0) if tp + fp else None,\n      recall_score(y, prediction, zero_division=0) if tp + fn else None,\n      f1_score(y, prediction, zero_division=0) if 2 * tp + fp + fn else None)"
  },
  {
   "id": "compare",
   "chapter": 4,
   "title": "④ 评分不变，比较几个门槛",
   "requires": [
    "data"
   ],
   "task": "运行；只改thresholds中的门槛，再重跑本格。不会改②③的门槛或结果。",
   "explain": "每个门槛都用同一份y和p。a、c、b、d对应TP、FN、FP、TN；这一步只重新判断与计数，不重新训练，也不修改评分。None仍表示精确率的分母为0。",
   "code": "thresholds = [.3, .5, .7, .9, 1.]\nfor t in thresholds:\n    if not np.isfinite(t) or not 0 <= t <= 1:\n        raise ValueError(\"门槛需在0到1之间\")\n    a, c, b, d = confusion_matrix(y, (p >= t).astype(int), labels=[1, 0]).ravel()\n    print(\"门槛 / TP / FN / FP / TN：\", t, a, c, b, d)\n    print(\"精确率 / 召回率：\", a / (a + b) if a + b else None, a / (a + c) if a + c else None)"
  }
 ],
 "chapters": [
  {
   "title": "90%准确率，为什么还可能没用？",
   "short": "准确率的局限",
   "duration": "6分钟",
   "html": "<p class=\"ml-lead\">要拦截广告，不能只问“总共答对多少”，还要问“广告拦住多少，正常通知错拦多少”。</p><p>本课固定100条模拟验证消息：广告10条，真实标签记1；正常通知90条，记0。正类是我们重点关注的广告，负类是通知；“正”不表示好，“负”也不表示坏。</p><p>假设一个方案把100条全部放行。90条通知都判断对了，10条广告却一条也没拦住。按“正确条数÷总条数”计算：</p><div class=\"ml-math\" data-tex=\"\\text{准确率}=\\frac{90}{100}=90\\%\">\\text{准确率}=\\frac{90}{100}=90\\%</div><p>这个90%是真的，但它没有完成拦广告的任务。两类数量相差很大时，数量多的一类会主导准确率，所以还要拆开看错误。</p><details class=\"ml-deeper\" id=\"mlm11Records\"><summary>查看完整100条消息、真实标签与固定评分</summary><p>评分p是本课给定的“像广告”程度，范围0～1；不是现场训练文本模型所得，也没有保证经过概率校准。标签用于检查预测是否正确，不参与修改评分。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>编号</th><th>真实类别</th><th>广告评分p</th><th>消息内容</th></tr></thead><tbody><tr><td>1</td><td>通知（0）</td><td>0.9</td><td>图书馆周三提供免费借阅服务（记录1）</td></tr><tr><td>2</td><td>通知（0）</td><td>0.8</td><td>请值日生放学后检查教室门窗（记录2）</td></tr><tr><td>3</td><td>广告（1）</td><td>0.95</td><td>限时优惠，立即购买学习礼包</td></tr><tr><td>4</td><td>通知（0）</td><td>0.6</td><td>本周五社团活动在操场举行（记录4）</td></tr><tr><td>5</td><td>通知（0）</td><td>0.5</td><td>校园义卖所得将捐给公益项目（记录5）</td></tr><tr><td>6</td><td>通知（0）</td><td>0.4</td><td>请按时归还体育器材（记录6）</td></tr><tr><td>7</td><td>通知（0）</td><td>0.35</td><td>科技节报名于明天截止（记录7）</td></tr><tr><td>8</td><td>通知（0）</td><td>0.3</td><td>请带好水杯参加校园劳动（记录8）</td></tr><tr><td>9</td><td>通知（0）</td><td>0.25</td><td>午休时请保持走廊安静（记录9）</td></tr><tr><td>10</td><td>通知（0）</td><td>0.2</td><td>明天音乐课调整到第二节（记录10）</td></tr><tr><td>11</td><td>通知（0）</td><td>0.15</td><td>校报征集校园摄影作品（记录11）</td></tr><tr><td>12</td><td>广告（1）</td><td>0.9</td><td>会员大促，充值送礼品</td></tr><tr><td>13</td><td>通知（0）</td><td>0.02</td><td>图书馆周三提供免费借阅服务（记录13）</td></tr><tr><td>14</td><td>通知（0）</td><td>0.03</td><td>请值日生放学后检查教室门窗（记录14）</td></tr><tr><td>15</td><td>通知（0）</td><td>0.04</td><td>本周五社团活动在操场举行（记录15）</td></tr><tr><td>16</td><td>通知（0）</td><td>0.05</td><td>校园义卖所得将捐给公益项目（记录16）</td></tr><tr><td>17</td><td>通知（0）</td><td>0.06</td><td>请按时归还体育器材（记录17）</td></tr><tr><td>18</td><td>通知（0）</td><td>0.07</td><td>科技节报名于明天截止（记录18）</td></tr><tr><td>19</td><td>通知（0）</td><td>0.08</td><td>请带好水杯参加校园劳动（记录19）</td></tr><tr><td>20</td><td>通知（0）</td><td>0.09</td><td>午休时请保持走廊安静（记录20）</td></tr><tr><td>21</td><td>通知（0）</td><td>0.1</td><td>明天音乐课调整到第二节（记录21）</td></tr><tr><td>22</td><td>通知（0）</td><td>0.11</td><td>校报征集校园摄影作品（记录22）</td></tr><tr><td>23</td><td>通知（0）</td><td>0.12</td><td>图书馆周三提供免费借阅服务（记录23）</td></tr><tr><td>24</td><td>广告（1）</td><td>0.85</td><td>品牌运动鞋今日特价</td></tr><tr><td>25</td><td>通知（0）</td><td>0.13</td><td>请值日生放学后检查教室门窗（记录25）</td></tr><tr><td>26</td><td>通知（0）</td><td>0.14</td><td>本周五社团活动在操场举行（记录26）</td></tr><tr><td>27</td><td>通知（0）</td><td>0.02</td><td>校园义卖所得将捐给公益项目（记录27）</td></tr><tr><td>28</td><td>通知（0）</td><td>0.03</td><td>请按时归还体育器材（记录28）</td></tr><tr><td>29</td><td>通知（0）</td><td>0.04</td><td>科技节报名于明天截止（记录29）</td></tr><tr><td>30</td><td>通知（0）</td><td>0.05</td><td>请带好水杯参加校园劳动（记录30）</td></tr><tr><td>31</td><td>广告（1）</td><td>0.8</td><td>精选零食满额包邮</td></tr><tr><td>32</td><td>通知（0）</td><td>0.06</td><td>午休时请保持走廊安静（记录32）</td></tr><tr><td>33</td><td>通知（0）</td><td>0.07</td><td>明天音乐课调整到第二节（记录33）</td></tr><tr><td>34</td><td>通知（0）</td><td>0.08</td><td>校报征集校园摄影作品（记录34）</td></tr><tr><td>35</td><td>通知（0）</td><td>0.09</td><td>图书馆周三提供免费借阅服务（记录35）</td></tr><tr><td>36</td><td>通知（0）</td><td>0.1</td><td>请值日生放学后检查教室门窗（记录36）</td></tr><tr><td>37</td><td>通知（0）</td><td>0.11</td><td>本周五社团活动在操场举行（记录37）</td></tr><tr><td>38</td><td>通知（0）</td><td>0.12</td><td>校园义卖所得将捐给公益项目（记录38）</td></tr><tr><td>39</td><td>通知（0）</td><td>0.13</td><td>请按时归还体育器材（记录39）</td></tr><tr><td>40</td><td>通知（0）</td><td>0.14</td><td>科技节报名于明天截止（记录40）</td></tr><tr><td>41</td><td>通知（0）</td><td>0.02</td><td>请带好水杯参加校园劳动（记录41）</td></tr><tr><td>42</td><td>通知（0）</td><td>0.03</td><td>午休时请保持走廊安静（记录42）</td></tr><tr><td>43</td><td>通知（0）</td><td>0.04</td><td>明天音乐课调整到第二节（记录43）</td></tr><tr><td>44</td><td>通知（0）</td><td>0.05</td><td>校报征集校园摄影作品（记录44）</td></tr><tr><td>45</td><td>广告（1）</td><td>0.75</td><td>付费课程促销，扫码咨询</td></tr><tr><td>46</td><td>通知（0）</td><td>0.06</td><td>图书馆周三提供免费借阅服务（记录46）</td></tr><tr><td>47</td><td>通知（0）</td><td>0.07</td><td>请值日生放学后检查教室门窗（记录47）</td></tr><tr><td>48</td><td>通知（0）</td><td>0.08</td><td>本周五社团活动在操场举行（记录48）</td></tr><tr><td>49</td><td>通知（0）</td><td>0.09</td><td>校园义卖所得将捐给公益项目（记录49）</td></tr><tr><td>50</td><td>通知（0）</td><td>0.1</td><td>请按时归还体育器材（记录50）</td></tr><tr><td>51</td><td>通知（0）</td><td>0.11</td><td>科技节报名于明天截止（记录51）</td></tr><tr><td>52</td><td>通知（0）</td><td>0.12</td><td>请带好水杯参加校园劳动（记录52）</td></tr><tr><td>53</td><td>广告（1）</td><td>0.7</td><td>商城文具折扣活动</td></tr><tr><td>54</td><td>通知（0）</td><td>0.13</td><td>午休时请保持走廊安静（记录54）</td></tr><tr><td>55</td><td>通知（0）</td><td>0.14</td><td>明天音乐课调整到第二节（记录55）</td></tr><tr><td>56</td><td>通知（0）</td><td>0.02</td><td>校报征集校园摄影作品（记录56）</td></tr><tr><td>57</td><td>通知（0）</td><td>0.03</td><td>图书馆周三提供免费借阅服务（记录57）</td></tr><tr><td>58</td><td>通知（0）</td><td>0.04</td><td>请值日生放学后检查教室门窗（记录58）</td></tr><tr><td>59</td><td>通知（0）</td><td>0.05</td><td>本周五社团活动在操场举行（记录59）</td></tr><tr><td>60</td><td>通知（0）</td><td>0.06</td><td>校园义卖所得将捐给公益项目（记录60）</td></tr><tr><td>61</td><td>通知（0）</td><td>0.07</td><td>请按时归还体育器材（记录61）</td></tr><tr><td>62</td><td>通知（0）</td><td>0.08</td><td>科技节报名于明天截止（记录62）</td></tr><tr><td>63</td><td>通知（0）</td><td>0.09</td><td>请带好水杯参加校园劳动（记录63）</td></tr><tr><td>64</td><td>广告（1）</td><td>0.65</td><td>订购套装享赠品</td></tr><tr><td>65</td><td>通知（0）</td><td>0.1</td><td>午休时请保持走廊安静（记录65）</td></tr><tr><td>66</td><td>通知（0）</td><td>0.11</td><td>明天音乐课调整到第二节（记录66）</td></tr><tr><td>67</td><td>通知（0）</td><td>0.12</td><td>校报征集校园摄影作品（记录67）</td></tr><tr><td>68</td><td>通知（0）</td><td>0.13</td><td>图书馆周三提供免费借阅服务（记录68）</td></tr><tr><td>69</td><td>通知（0）</td><td>0.14</td><td>请值日生放学后检查教室门窗（记录69）</td></tr><tr><td>70</td><td>通知（0）</td><td>0.02</td><td>本周五社团活动在操场举行（记录70）</td></tr><tr><td>71</td><td>通知（0）</td><td>0.03</td><td>校园义卖所得将捐给公益项目（记录71）</td></tr><tr><td>72</td><td>广告（1）</td><td>0.55</td><td>新品耳机推广，点击购买</td></tr><tr><td>73</td><td>通知（0）</td><td>0.04</td><td>请按时归还体育器材（记录73）</td></tr><tr><td>74</td><td>通知（0）</td><td>0.05</td><td>科技节报名于明天截止（记录74）</td></tr><tr><td>75</td><td>通知（0）</td><td>0.06</td><td>请带好水杯参加校园劳动（记录75）</td></tr><tr><td>76</td><td>通知（0）</td><td>0.07</td><td>午休时请保持走廊安静（记录76）</td></tr><tr><td>77</td><td>通知（0）</td><td>0.08</td><td>明天音乐课调整到第二节（记录77）</td></tr><tr><td>78</td><td>通知（0）</td><td>0.09</td><td>校报征集校园摄影作品（记录78）</td></tr><tr><td>79</td><td>通知（0）</td><td>0.1</td><td>图书馆周三提供免费借阅服务（记录79）</td></tr><tr><td>80</td><td>通知（0）</td><td>0.11</td><td>请值日生放学后检查教室门窗（记录80）</td></tr><tr><td>81</td><td>通知（0）</td><td>0.12</td><td>本周五社团活动在操场举行（记录81）</td></tr><tr><td>82</td><td>通知（0）</td><td>0.13</td><td>校园义卖所得将捐给公益项目（记录82）</td></tr><tr><td>83</td><td>通知（0）</td><td>0.14</td><td>请按时归还体育器材（记录83）</td></tr><tr><td>84</td><td>通知（0）</td><td>0.02</td><td>科技节报名于明天截止（记录84）</td></tr><tr><td>85</td><td>通知（0）</td><td>0.03</td><td>请带好水杯参加校园劳动（记录85）</td></tr><tr><td>86</td><td>广告（1）</td><td>0.4</td><td>周末商场服装促销</td></tr><tr><td>87</td><td>通知（0）</td><td>0.04</td><td>午休时请保持走廊安静（记录87）</td></tr><tr><td>88</td><td>通知（0）</td><td>0.05</td><td>明天音乐课调整到第二节（记录88）</td></tr><tr><td>89</td><td>通知（0）</td><td>0.06</td><td>校报征集校园摄影作品（记录89）</td></tr><tr><td>90</td><td>通知（0）</td><td>0.07</td><td>图书馆周三提供免费借阅服务（记录90）</td></tr><tr><td>91</td><td>通知（0）</td><td>0.08</td><td>请值日生放学后检查教室门窗（记录91）</td></tr><tr><td>92</td><td>通知（0）</td><td>0.09</td><td>本周五社团活动在操场举行（记录92）</td></tr><tr><td>93</td><td>通知（0）</td><td>0.1</td><td>校园义卖所得将捐给公益项目（记录93）</td></tr><tr><td>94</td><td>通知（0）</td><td>0.11</td><td>请按时归还体育器材（记录94）</td></tr><tr><td>95</td><td>通知（0）</td><td>0.12</td><td>科技节报名于明天截止（记录95）</td></tr><tr><td>96</td><td>通知（0）</td><td>0.13</td><td>请带好水杯参加校园劳动（记录96）</td></tr><tr><td>97</td><td>广告（1）</td><td>0.2</td><td>付费游戏礼包销售</td></tr><tr><td>98</td><td>通知（0）</td><td>0.14</td><td>午休时请保持走廊安静（记录98）</td></tr><tr><td>99</td><td>通知（0）</td><td>0.02</td><td>明天音乐课调整到第二节（记录99）</td></tr><tr><td>100</td><td>通知（0）</td><td>0.03</td><td>校报征集校园摄影作品（记录100）</td></tr></tbody></table></div></details><div class=\"ml-note\">本课学习怎样评价分类结果，不重新训练模型。全部消息和评分固定，改变门槛只改变“拦截/放行”的判断。</div>"
  },
  {
   "title": "四个格子，推导三个常用指标",
   "short": "混淆矩阵与指标",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">先数清四种结果，再决定分子、分母。混淆矩阵就是把“真实类别”和“预测类别”交叉成表。</p><p>固定门槛50%：p≥0.5预测为广告、拦截；p&lt;0.5预测为通知、放行。等于门槛也拦截。逐条整理100条记录，得到：</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>真实类别 ↓ / 模型判断 →</th><th>拦截：预测1</th><th>放行：预测0</th></tr></thead><tbody><tr><td>广告：真实1</td><td>TP 正确拦截：8条</td><td>FN 漏拦广告：2条</td></tr><tr><td>通知：真实0</td><td>FP 误拦通知：4条</td><td>TN 正确放行：86条</td></tr></tbody></table></div><p>真实类别决定行，预测决定列。T/F表示对/错，P/N表示预测为正类/负类。因此TP、TN判断正确，FP误拦通知，FN漏拦广告。四格互不重复，也没有遗漏：</p><div class=\"ml-math\" data-tex=\"N=TP+FN+FP+TN=8+2+4+86=100\">N=TP+FN+FP+TN=8+2+4+86=100</div><h3>1. 准确率：全部消息中，判断对了多少？</h3><p>正确的两格是TP和TN。把它们相加，除以全部N条：</p><div class=\"ml-math\" data-tex=\"A=\\frac{TP+TN}{N}=\\frac{8+86}{100}=94\\%\">A=\\frac{TP+TN}{N}=\\frac{8+86}{100}=94\\%</div><h3>2. 精确率：被拦下来的，有多少真是广告？</h3><p>只看“拦截”这一列：8条真广告、4条误拦通知，共12条；其中真正广告的占比为：</p><div class=\"ml-math\" data-tex=\"P=\\frac{TP}{TP+FP}=\\frac8{8+4}=\\frac8{12}\\approx66.7\\%\">P=\\frac{TP}{TP+FP}=\\frac8{8+4}=\\frac8{12}\\approx66.7\\%</div><h3>3. 召回率：真实广告中，成功拦住多少？</h3><p>只看“真实广告”这一行：8条拦住、2条漏掉，共10条；成功拦住的占比为：</p><div class=\"ml-math\" data-tex=\"R=\\frac{TP}{TP+FN}=\\frac8{8+2}=\\frac8{10}=80\\%\">R=\\frac{TP}{TP+FN}=\\frac8{8+2}=\\frac8{10}=80\\%</div><p>精确率与召回率的分子都是TP，问题却不同：前者担心“拦下来的掺了多少通知”，后者担心“广告漏掉多少”。P在这里是精确率缩写，不是单条消息的评分p。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>指标</th><th>先限定的范围</th><th>分子</th><th>分母</th></tr></thead><tbody><tr><td>准确率A</td><td>全部消息</td><td>TP+TN=94</td><td>N=100</td></tr><tr><td>精确率P</td><td>被拦截的消息</td><td>TP=8</td><td>TP+FP=12</td></tr><tr><td>召回率R</td><td>真实广告</td><td>TP=8</td><td>TP+FN=10</td></tr></tbody></table></div><div id=\"mlm11MetricVisual\" data-mlm11-visual-slot=\"metric\"></div><details class=\"ml-deeper\"><summary>分母为0时，为什么不能算？</summary><p>如果一条都没拦截，TP+FP=0，精确率就是0/0，没有可计算的比例；不能说100%，也不能直接把数学结果写成0。工具有时约定返回0，需要分清“输出约定”和“有定义的比例”。</p><p>没有真实广告时，召回率同样无法计算。本课有10条广告：全部放行时，精确率无法计算，召回率0/10=0%，准确率90%。</p></details>"
  },
  {
   "title": "F1怎样兼顾精确率和召回率？",
   "short": "推导F1",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">F1把精确率P和召回率R合成一个数，采用调和平均，较小的一项会明显拉低结果。</p><p>普通平均是(P+R)/2；调和平均先取倒数、求平均，再取倒数。P、R都大于0时：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}F_1&amp;=\\frac1{\\frac12(\\frac1P+\\frac1R)}\\\\&amp;=\\frac1{\\frac{P+R}{2PR}}=\\frac{2PR}{P+R}\\end{aligned}\">\\begin{aligned}F_1&amp;=\\frac1{\\frac12(\\frac1P+\\frac1R)}\\\\&amp;=\\frac1{\\frac{P+R}{2PR}}=\\frac{2PR}{P+R}\\end{aligned}</div><p>代入本课P=8/12=2/3、R=8/10=4/5，先分别计算分子与分母，再相除：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}2PR&amp;=2\\times\\frac23\\times\\frac45=\\frac{16}{15}\\\\P+R&amp;=\\frac23+\\frac45=\\frac{22}{15}\\\\F_1&amp;=\\frac{16/15}{22/15}=\\frac8{11}\\approx72.7\\%\\end{aligned}\">\\begin{aligned}2PR&amp;=2\\times\\frac23\\times\\frac45=\\frac{16}{15}\\\\P+R&amp;=\\frac23+\\frac45=\\frac{22}{15}\\\\F_1&amp;=\\frac{16/15}{22/15}=\\frac8{11}\\approx72.7\\%\\end{aligned}</div><p>例如P=100%、R=10%，普通平均55%，F1只有约18.2%，提醒我们召回率很低。</p><details class=\"ml-deeper\"><summary>从P、R的分式，推成直接数四格的公式</summary><p>令a=TP、b=FP、c=FN，且a&gt;0。将P=a/(a+b)、R=a/(a+c)分别代入，再通分：</p><div class=\"ml-math\" data-tex=\"\\begin{aligned}2PR&amp;=\\frac{2a^2}{(a+b)(a+c)}\\\\P+R&amp;=\\frac{a(a+c)+a(a+b)}{(a+b)(a+c)}\\\\&amp;=\\frac{a(2a+b+c)}{(a+b)(a+c)}\\\\F_1&amp;=\\frac{2a^2}{a(2a+b+c)}\\\\&amp;=\\frac{2a}{2a+b+c}\\end{aligned}\">\\begin{aligned}2PR&amp;=\\frac{2a^2}{(a+b)(a+c)}\\\\P+R&amp;=\\frac{a(a+c)+a(a+b)}{(a+b)(a+c)}\\\\&amp;=\\frac{a(2a+b+c)}{(a+b)(a+c)}\\\\F_1&amp;=\\frac{2a^2}{a(2a+b+c)}\\\\&amp;=\\frac{2a}{2a+b+c}\\end{aligned}</div><div class=\"ml-math\" data-tex=\"F_1=\\frac{2TP}{2TP+FP+FN}=\\frac{16}{16+4+2}\\approx72.7\\%\">F_1=\\frac{2TP}{2TP+FP+FN}=\\frac{16}{16+4+2}\\approx72.7\\%</div><p>TP=0时不能照前面约去TP；通常用计数式延伸：分母大于0时F1为0，分母也为0时无法计算。全部放行本课消息，F1=0/(0+0+10)=0。</p></details><p>F1没有用TN，也没有区分误拦和漏拦的不同代价。它提供一种汇总方式，不能替你决定任务目标；评价时仍要看原来的四格。</p>"
  },
  {
   "title": "评分不变，门槛怎样改变结果？",
   "short": "门槛与动画",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">门槛变了，是同一批评分换一种判断规则；不是模型重新学习，也不会改变消息的真实标签。</p><p>以72号广告为例，固定评分p=0.55。门槛0.5时，0.55≥0.5，拦截、进入TP；门槛0.7时，0.55&lt;0.7，放行、进入FN。它从未变成真实通知，只是被漏拦了。</p><div id=\"mlm11ThresholdVisual\" data-mlm11-visual-slot=\"threshold\"></div><h3>同一批数据的参考对照</h3><p>下面按固定评分直接计数，供阅读；动画及Python输出各自标明当前门槛。</p><div class=\"ml-table-scroll\"><table class=\"ml-table\"><thead><tr><th>门槛</th><th>TP / FN</th><th>FP / TN</th><th>精确率P</th><th>召回率R</th></tr></thead><tbody><tr><td>0.3</td><td>9 / 1</td><td>7 / 83</td><td>56.3%</td><td>90.0%</td></tr><tr><td>0.5</td><td>8 / 2</td><td>4 / 86</td><td>66.7%</td><td>80.0%</td></tr><tr><td>0.7</td><td>6 / 4</td><td>2 / 88</td><td>75.0%</td><td>60.0%</td></tr><tr><td>0.9</td><td>2 / 8</td><td>1 / 89</td><td>66.7%</td><td>20.0%</td></tr><tr><td>1</td><td>0 / 10</td><td>0 / 90</td><td>无法计算</td><td>0.0%</td></tr></tbody></table></div><p>提高门槛只会让部分消息从拦截改为放行，因此FP不会增多、FN不会减少。但精确率是两个条数之比，不保证总会提高：本例门槛0.7时75%，到0.9反而降为66.7%。</p><p>门槛0.5与0.7的准确率都94%，漏拦/误拦却不同。选门槛要看哪种错误更难接受，并用相同验证数据比较；选定后再用新的独立测试验收。本课没有独立测试。</p>"
  },
  {
   "title": "四格短Python，核对四格与指标",
   "short": "用代码核对",
   "duration": "12分钟",
   "html": "<p class=\"ml-lead\">准备标签与评分 → 统计四格 → 手算指标并核对 → 比较门槛。代码已写好，按顺序运行。</p><p>不训练新模型，不绘图，不打印100条长消息；完整数据可在01展开。修改门槛后，重跑本格及依赖格。正文参考表与动画不随代码编辑改变。</p><div id=\"mlm11PythonControls\"></div><div data-mlm11-code-slot=\"data\"></div><div data-mlm11-code-slot=\"counts\"></div><div data-mlm11-code-slot=\"metrics\"></div><div data-mlm11-code-slot=\"compare\"></div><div id=\"mlm11Reflection\"></div><section class=\"ml-finish\"><h3>学完带走讲义与记录</h3><p>填写并点击“保存这份说明”后，再下载学习记录TXT交给老师。TXT包含题目、学生信息和已保存回答；Notebook保留完整讲义、代码与实际输出。</p><p>客户端无需安装Python，运行资源随本站和便携版提供。Notebook含完整讲义、推导、数据表、当前代码与真实输出、动画门槛和四格。菜单往返留草稿，刷新重来；需要留存请下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-mlm11-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-mlm11-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "reference": {
  "baseline": {
   "threshold": 0.5,
   "allPass": true,
   "n": 100,
   "tp": 0,
   "fn": 10,
   "fp": 0,
   "tn": 90,
   "accuracy": 0.9,
   "precision": null,
   "recall": 0,
   "f1": 0,
   "rows": [
    {
     "id": 1,
     "y": 0,
     "p": 0.9,
     "text": "图书馆周三提供免费借阅服务（记录1）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 2,
     "y": 0,
     "p": 0.8,
     "text": "请值日生放学后检查教室门窗（记录2）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 3,
     "y": 1,
     "p": 0.95,
     "text": "限时优惠，立即购买学习礼包",
     "prediction": 0,
     "group": "fn"
    },
    {
     "id": 4,
     "y": 0,
     "p": 0.6,
     "text": "本周五社团活动在操场举行（记录4）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 5,
     "y": 0,
     "p": 0.5,
     "text": "校园义卖所得将捐给公益项目（记录5）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 6,
     "y": 0,
     "p": 0.4,
     "text": "请按时归还体育器材（记录6）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 7,
     "y": 0,
     "p": 0.35,
     "text": "科技节报名于明天截止（记录7）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 8,
     "y": 0,
     "p": 0.3,
     "text": "请带好水杯参加校园劳动（记录8）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 9,
     "y": 0,
     "p": 0.25,
     "text": "午休时请保持走廊安静（记录9）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 10,
     "y": 0,
     "p": 0.2,
     "text": "明天音乐课调整到第二节（记录10）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 11,
     "y": 0,
     "p": 0.15,
     "text": "校报征集校园摄影作品（记录11）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 12,
     "y": 1,
     "p": 0.9,
     "text": "会员大促，充值送礼品",
     "prediction": 0,
     "group": "fn"
    },
    {
     "id": 13,
     "y": 0,
     "p": 0.02,
     "text": "图书馆周三提供免费借阅服务（记录13）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 14,
     "y": 0,
     "p": 0.03,
     "text": "请值日生放学后检查教室门窗（记录14）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 15,
     "y": 0,
     "p": 0.04,
     "text": "本周五社团活动在操场举行（记录15）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 16,
     "y": 0,
     "p": 0.05,
     "text": "校园义卖所得将捐给公益项目（记录16）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 17,
     "y": 0,
     "p": 0.06,
     "text": "请按时归还体育器材（记录17）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 18,
     "y": 0,
     "p": 0.07,
     "text": "科技节报名于明天截止（记录18）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 19,
     "y": 0,
     "p": 0.08,
     "text": "请带好水杯参加校园劳动（记录19）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 20,
     "y": 0,
     "p": 0.09,
     "text": "午休时请保持走廊安静（记录20）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 21,
     "y": 0,
     "p": 0.1,
     "text": "明天音乐课调整到第二节（记录21）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 22,
     "y": 0,
     "p": 0.11,
     "text": "校报征集校园摄影作品（记录22）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 23,
     "y": 0,
     "p": 0.12,
     "text": "图书馆周三提供免费借阅服务（记录23）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 24,
     "y": 1,
     "p": 0.85,
     "text": "品牌运动鞋今日特价",
     "prediction": 0,
     "group": "fn"
    },
    {
     "id": 25,
     "y": 0,
     "p": 0.13,
     "text": "请值日生放学后检查教室门窗（记录25）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 26,
     "y": 0,
     "p": 0.14,
     "text": "本周五社团活动在操场举行（记录26）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 27,
     "y": 0,
     "p": 0.02,
     "text": "校园义卖所得将捐给公益项目（记录27）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 28,
     "y": 0,
     "p": 0.03,
     "text": "请按时归还体育器材（记录28）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 29,
     "y": 0,
     "p": 0.04,
     "text": "科技节报名于明天截止（记录29）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 30,
     "y": 0,
     "p": 0.05,
     "text": "请带好水杯参加校园劳动（记录30）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 31,
     "y": 1,
     "p": 0.8,
     "text": "精选零食满额包邮",
     "prediction": 0,
     "group": "fn"
    },
    {
     "id": 32,
     "y": 0,
     "p": 0.06,
     "text": "午休时请保持走廊安静（记录32）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 33,
     "y": 0,
     "p": 0.07,
     "text": "明天音乐课调整到第二节（记录33）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 34,
     "y": 0,
     "p": 0.08,
     "text": "校报征集校园摄影作品（记录34）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 35,
     "y": 0,
     "p": 0.09,
     "text": "图书馆周三提供免费借阅服务（记录35）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 36,
     "y": 0,
     "p": 0.1,
     "text": "请值日生放学后检查教室门窗（记录36）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 37,
     "y": 0,
     "p": 0.11,
     "text": "本周五社团活动在操场举行（记录37）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 38,
     "y": 0,
     "p": 0.12,
     "text": "校园义卖所得将捐给公益项目（记录38）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 39,
     "y": 0,
     "p": 0.13,
     "text": "请按时归还体育器材（记录39）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 40,
     "y": 0,
     "p": 0.14,
     "text": "科技节报名于明天截止（记录40）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 41,
     "y": 0,
     "p": 0.02,
     "text": "请带好水杯参加校园劳动（记录41）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 42,
     "y": 0,
     "p": 0.03,
     "text": "午休时请保持走廊安静（记录42）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 43,
     "y": 0,
     "p": 0.04,
     "text": "明天音乐课调整到第二节（记录43）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 44,
     "y": 0,
     "p": 0.05,
     "text": "校报征集校园摄影作品（记录44）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 45,
     "y": 1,
     "p": 0.75,
     "text": "付费课程促销，扫码咨询",
     "prediction": 0,
     "group": "fn"
    },
    {
     "id": 46,
     "y": 0,
     "p": 0.06,
     "text": "图书馆周三提供免费借阅服务（记录46）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 47,
     "y": 0,
     "p": 0.07,
     "text": "请值日生放学后检查教室门窗（记录47）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 48,
     "y": 0,
     "p": 0.08,
     "text": "本周五社团活动在操场举行（记录48）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 49,
     "y": 0,
     "p": 0.09,
     "text": "校园义卖所得将捐给公益项目（记录49）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 50,
     "y": 0,
     "p": 0.1,
     "text": "请按时归还体育器材（记录50）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 51,
     "y": 0,
     "p": 0.11,
     "text": "科技节报名于明天截止（记录51）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 52,
     "y": 0,
     "p": 0.12,
     "text": "请带好水杯参加校园劳动（记录52）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 53,
     "y": 1,
     "p": 0.7,
     "text": "商城文具折扣活动",
     "prediction": 0,
     "group": "fn"
    },
    {
     "id": 54,
     "y": 0,
     "p": 0.13,
     "text": "午休时请保持走廊安静（记录54）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 55,
     "y": 0,
     "p": 0.14,
     "text": "明天音乐课调整到第二节（记录55）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 56,
     "y": 0,
     "p": 0.02,
     "text": "校报征集校园摄影作品（记录56）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 57,
     "y": 0,
     "p": 0.03,
     "text": "图书馆周三提供免费借阅服务（记录57）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 58,
     "y": 0,
     "p": 0.04,
     "text": "请值日生放学后检查教室门窗（记录58）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 59,
     "y": 0,
     "p": 0.05,
     "text": "本周五社团活动在操场举行（记录59）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 60,
     "y": 0,
     "p": 0.06,
     "text": "校园义卖所得将捐给公益项目（记录60）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 61,
     "y": 0,
     "p": 0.07,
     "text": "请按时归还体育器材（记录61）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 62,
     "y": 0,
     "p": 0.08,
     "text": "科技节报名于明天截止（记录62）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 63,
     "y": 0,
     "p": 0.09,
     "text": "请带好水杯参加校园劳动（记录63）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 64,
     "y": 1,
     "p": 0.65,
     "text": "订购套装享赠品",
     "prediction": 0,
     "group": "fn"
    },
    {
     "id": 65,
     "y": 0,
     "p": 0.1,
     "text": "午休时请保持走廊安静（记录65）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 66,
     "y": 0,
     "p": 0.11,
     "text": "明天音乐课调整到第二节（记录66）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 67,
     "y": 0,
     "p": 0.12,
     "text": "校报征集校园摄影作品（记录67）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 68,
     "y": 0,
     "p": 0.13,
     "text": "图书馆周三提供免费借阅服务（记录68）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 69,
     "y": 0,
     "p": 0.14,
     "text": "请值日生放学后检查教室门窗（记录69）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 70,
     "y": 0,
     "p": 0.02,
     "text": "本周五社团活动在操场举行（记录70）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 71,
     "y": 0,
     "p": 0.03,
     "text": "校园义卖所得将捐给公益项目（记录71）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 72,
     "y": 1,
     "p": 0.55,
     "text": "新品耳机推广，点击购买",
     "prediction": 0,
     "group": "fn"
    },
    {
     "id": 73,
     "y": 0,
     "p": 0.04,
     "text": "请按时归还体育器材（记录73）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 74,
     "y": 0,
     "p": 0.05,
     "text": "科技节报名于明天截止（记录74）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 75,
     "y": 0,
     "p": 0.06,
     "text": "请带好水杯参加校园劳动（记录75）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 76,
     "y": 0,
     "p": 0.07,
     "text": "午休时请保持走廊安静（记录76）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 77,
     "y": 0,
     "p": 0.08,
     "text": "明天音乐课调整到第二节（记录77）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 78,
     "y": 0,
     "p": 0.09,
     "text": "校报征集校园摄影作品（记录78）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 79,
     "y": 0,
     "p": 0.1,
     "text": "图书馆周三提供免费借阅服务（记录79）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 80,
     "y": 0,
     "p": 0.11,
     "text": "请值日生放学后检查教室门窗（记录80）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 81,
     "y": 0,
     "p": 0.12,
     "text": "本周五社团活动在操场举行（记录81）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 82,
     "y": 0,
     "p": 0.13,
     "text": "校园义卖所得将捐给公益项目（记录82）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 83,
     "y": 0,
     "p": 0.14,
     "text": "请按时归还体育器材（记录83）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 84,
     "y": 0,
     "p": 0.02,
     "text": "科技节报名于明天截止（记录84）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 85,
     "y": 0,
     "p": 0.03,
     "text": "请带好水杯参加校园劳动（记录85）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 86,
     "y": 1,
     "p": 0.4,
     "text": "周末商场服装促销",
     "prediction": 0,
     "group": "fn"
    },
    {
     "id": 87,
     "y": 0,
     "p": 0.04,
     "text": "午休时请保持走廊安静（记录87）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 88,
     "y": 0,
     "p": 0.05,
     "text": "明天音乐课调整到第二节（记录88）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 89,
     "y": 0,
     "p": 0.06,
     "text": "校报征集校园摄影作品（记录89）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 90,
     "y": 0,
     "p": 0.07,
     "text": "图书馆周三提供免费借阅服务（记录90）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 91,
     "y": 0,
     "p": 0.08,
     "text": "请值日生放学后检查教室门窗（记录91）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 92,
     "y": 0,
     "p": 0.09,
     "text": "本周五社团活动在操场举行（记录92）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 93,
     "y": 0,
     "p": 0.1,
     "text": "校园义卖所得将捐给公益项目（记录93）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 94,
     "y": 0,
     "p": 0.11,
     "text": "请按时归还体育器材（记录94）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 95,
     "y": 0,
     "p": 0.12,
     "text": "科技节报名于明天截止（记录95）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 96,
     "y": 0,
     "p": 0.13,
     "text": "请带好水杯参加校园劳动（记录96）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 97,
     "y": 1,
     "p": 0.2,
     "text": "付费游戏礼包销售",
     "prediction": 0,
     "group": "fn"
    },
    {
     "id": 98,
     "y": 0,
     "p": 0.14,
     "text": "午休时请保持走廊安静（记录98）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 99,
     "y": 0,
     "p": 0.02,
     "text": "明天音乐课调整到第二节（记录99）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 100,
     "y": 0,
     "p": 0.03,
     "text": "校报征集校园摄影作品（记录100）",
     "prediction": 0,
     "group": "tn"
    }
   ]
  },
  "half": {
   "threshold": 0.5,
   "allPass": false,
   "n": 100,
   "tp": 8,
   "fn": 2,
   "fp": 4,
   "tn": 86,
   "accuracy": 0.94,
   "precision": 0.6666666666666666,
   "recall": 0.8,
   "f1": 0.7272727272727273,
   "rows": [
    {
     "id": 1,
     "y": 0,
     "p": 0.9,
     "text": "图书馆周三提供免费借阅服务（记录1）",
     "prediction": 1,
     "group": "fp"
    },
    {
     "id": 2,
     "y": 0,
     "p": 0.8,
     "text": "请值日生放学后检查教室门窗（记录2）",
     "prediction": 1,
     "group": "fp"
    },
    {
     "id": 3,
     "y": 1,
     "p": 0.95,
     "text": "限时优惠，立即购买学习礼包",
     "prediction": 1,
     "group": "tp"
    },
    {
     "id": 4,
     "y": 0,
     "p": 0.6,
     "text": "本周五社团活动在操场举行（记录4）",
     "prediction": 1,
     "group": "fp"
    },
    {
     "id": 5,
     "y": 0,
     "p": 0.5,
     "text": "校园义卖所得将捐给公益项目（记录5）",
     "prediction": 1,
     "group": "fp"
    },
    {
     "id": 6,
     "y": 0,
     "p": 0.4,
     "text": "请按时归还体育器材（记录6）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 7,
     "y": 0,
     "p": 0.35,
     "text": "科技节报名于明天截止（记录7）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 8,
     "y": 0,
     "p": 0.3,
     "text": "请带好水杯参加校园劳动（记录8）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 9,
     "y": 0,
     "p": 0.25,
     "text": "午休时请保持走廊安静（记录9）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 10,
     "y": 0,
     "p": 0.2,
     "text": "明天音乐课调整到第二节（记录10）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 11,
     "y": 0,
     "p": 0.15,
     "text": "校报征集校园摄影作品（记录11）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 12,
     "y": 1,
     "p": 0.9,
     "text": "会员大促，充值送礼品",
     "prediction": 1,
     "group": "tp"
    },
    {
     "id": 13,
     "y": 0,
     "p": 0.02,
     "text": "图书馆周三提供免费借阅服务（记录13）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 14,
     "y": 0,
     "p": 0.03,
     "text": "请值日生放学后检查教室门窗（记录14）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 15,
     "y": 0,
     "p": 0.04,
     "text": "本周五社团活动在操场举行（记录15）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 16,
     "y": 0,
     "p": 0.05,
     "text": "校园义卖所得将捐给公益项目（记录16）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 17,
     "y": 0,
     "p": 0.06,
     "text": "请按时归还体育器材（记录17）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 18,
     "y": 0,
     "p": 0.07,
     "text": "科技节报名于明天截止（记录18）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 19,
     "y": 0,
     "p": 0.08,
     "text": "请带好水杯参加校园劳动（记录19）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 20,
     "y": 0,
     "p": 0.09,
     "text": "午休时请保持走廊安静（记录20）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 21,
     "y": 0,
     "p": 0.1,
     "text": "明天音乐课调整到第二节（记录21）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 22,
     "y": 0,
     "p": 0.11,
     "text": "校报征集校园摄影作品（记录22）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 23,
     "y": 0,
     "p": 0.12,
     "text": "图书馆周三提供免费借阅服务（记录23）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 24,
     "y": 1,
     "p": 0.85,
     "text": "品牌运动鞋今日特价",
     "prediction": 1,
     "group": "tp"
    },
    {
     "id": 25,
     "y": 0,
     "p": 0.13,
     "text": "请值日生放学后检查教室门窗（记录25）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 26,
     "y": 0,
     "p": 0.14,
     "text": "本周五社团活动在操场举行（记录26）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 27,
     "y": 0,
     "p": 0.02,
     "text": "校园义卖所得将捐给公益项目（记录27）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 28,
     "y": 0,
     "p": 0.03,
     "text": "请按时归还体育器材（记录28）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 29,
     "y": 0,
     "p": 0.04,
     "text": "科技节报名于明天截止（记录29）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 30,
     "y": 0,
     "p": 0.05,
     "text": "请带好水杯参加校园劳动（记录30）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 31,
     "y": 1,
     "p": 0.8,
     "text": "精选零食满额包邮",
     "prediction": 1,
     "group": "tp"
    },
    {
     "id": 32,
     "y": 0,
     "p": 0.06,
     "text": "午休时请保持走廊安静（记录32）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 33,
     "y": 0,
     "p": 0.07,
     "text": "明天音乐课调整到第二节（记录33）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 34,
     "y": 0,
     "p": 0.08,
     "text": "校报征集校园摄影作品（记录34）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 35,
     "y": 0,
     "p": 0.09,
     "text": "图书馆周三提供免费借阅服务（记录35）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 36,
     "y": 0,
     "p": 0.1,
     "text": "请值日生放学后检查教室门窗（记录36）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 37,
     "y": 0,
     "p": 0.11,
     "text": "本周五社团活动在操场举行（记录37）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 38,
     "y": 0,
     "p": 0.12,
     "text": "校园义卖所得将捐给公益项目（记录38）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 39,
     "y": 0,
     "p": 0.13,
     "text": "请按时归还体育器材（记录39）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 40,
     "y": 0,
     "p": 0.14,
     "text": "科技节报名于明天截止（记录40）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 41,
     "y": 0,
     "p": 0.02,
     "text": "请带好水杯参加校园劳动（记录41）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 42,
     "y": 0,
     "p": 0.03,
     "text": "午休时请保持走廊安静（记录42）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 43,
     "y": 0,
     "p": 0.04,
     "text": "明天音乐课调整到第二节（记录43）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 44,
     "y": 0,
     "p": 0.05,
     "text": "校报征集校园摄影作品（记录44）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 45,
     "y": 1,
     "p": 0.75,
     "text": "付费课程促销，扫码咨询",
     "prediction": 1,
     "group": "tp"
    },
    {
     "id": 46,
     "y": 0,
     "p": 0.06,
     "text": "图书馆周三提供免费借阅服务（记录46）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 47,
     "y": 0,
     "p": 0.07,
     "text": "请值日生放学后检查教室门窗（记录47）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 48,
     "y": 0,
     "p": 0.08,
     "text": "本周五社团活动在操场举行（记录48）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 49,
     "y": 0,
     "p": 0.09,
     "text": "校园义卖所得将捐给公益项目（记录49）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 50,
     "y": 0,
     "p": 0.1,
     "text": "请按时归还体育器材（记录50）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 51,
     "y": 0,
     "p": 0.11,
     "text": "科技节报名于明天截止（记录51）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 52,
     "y": 0,
     "p": 0.12,
     "text": "请带好水杯参加校园劳动（记录52）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 53,
     "y": 1,
     "p": 0.7,
     "text": "商城文具折扣活动",
     "prediction": 1,
     "group": "tp"
    },
    {
     "id": 54,
     "y": 0,
     "p": 0.13,
     "text": "午休时请保持走廊安静（记录54）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 55,
     "y": 0,
     "p": 0.14,
     "text": "明天音乐课调整到第二节（记录55）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 56,
     "y": 0,
     "p": 0.02,
     "text": "校报征集校园摄影作品（记录56）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 57,
     "y": 0,
     "p": 0.03,
     "text": "图书馆周三提供免费借阅服务（记录57）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 58,
     "y": 0,
     "p": 0.04,
     "text": "请值日生放学后检查教室门窗（记录58）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 59,
     "y": 0,
     "p": 0.05,
     "text": "本周五社团活动在操场举行（记录59）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 60,
     "y": 0,
     "p": 0.06,
     "text": "校园义卖所得将捐给公益项目（记录60）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 61,
     "y": 0,
     "p": 0.07,
     "text": "请按时归还体育器材（记录61）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 62,
     "y": 0,
     "p": 0.08,
     "text": "科技节报名于明天截止（记录62）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 63,
     "y": 0,
     "p": 0.09,
     "text": "请带好水杯参加校园劳动（记录63）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 64,
     "y": 1,
     "p": 0.65,
     "text": "订购套装享赠品",
     "prediction": 1,
     "group": "tp"
    },
    {
     "id": 65,
     "y": 0,
     "p": 0.1,
     "text": "午休时请保持走廊安静（记录65）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 66,
     "y": 0,
     "p": 0.11,
     "text": "明天音乐课调整到第二节（记录66）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 67,
     "y": 0,
     "p": 0.12,
     "text": "校报征集校园摄影作品（记录67）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 68,
     "y": 0,
     "p": 0.13,
     "text": "图书馆周三提供免费借阅服务（记录68）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 69,
     "y": 0,
     "p": 0.14,
     "text": "请值日生放学后检查教室门窗（记录69）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 70,
     "y": 0,
     "p": 0.02,
     "text": "本周五社团活动在操场举行（记录70）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 71,
     "y": 0,
     "p": 0.03,
     "text": "校园义卖所得将捐给公益项目（记录71）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 72,
     "y": 1,
     "p": 0.55,
     "text": "新品耳机推广，点击购买",
     "prediction": 1,
     "group": "tp"
    },
    {
     "id": 73,
     "y": 0,
     "p": 0.04,
     "text": "请按时归还体育器材（记录73）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 74,
     "y": 0,
     "p": 0.05,
     "text": "科技节报名于明天截止（记录74）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 75,
     "y": 0,
     "p": 0.06,
     "text": "请带好水杯参加校园劳动（记录75）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 76,
     "y": 0,
     "p": 0.07,
     "text": "午休时请保持走廊安静（记录76）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 77,
     "y": 0,
     "p": 0.08,
     "text": "明天音乐课调整到第二节（记录77）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 78,
     "y": 0,
     "p": 0.09,
     "text": "校报征集校园摄影作品（记录78）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 79,
     "y": 0,
     "p": 0.1,
     "text": "图书馆周三提供免费借阅服务（记录79）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 80,
     "y": 0,
     "p": 0.11,
     "text": "请值日生放学后检查教室门窗（记录80）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 81,
     "y": 0,
     "p": 0.12,
     "text": "本周五社团活动在操场举行（记录81）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 82,
     "y": 0,
     "p": 0.13,
     "text": "校园义卖所得将捐给公益项目（记录82）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 83,
     "y": 0,
     "p": 0.14,
     "text": "请按时归还体育器材（记录83）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 84,
     "y": 0,
     "p": 0.02,
     "text": "科技节报名于明天截止（记录84）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 85,
     "y": 0,
     "p": 0.03,
     "text": "请带好水杯参加校园劳动（记录85）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 86,
     "y": 1,
     "p": 0.4,
     "text": "周末商场服装促销",
     "prediction": 0,
     "group": "fn"
    },
    {
     "id": 87,
     "y": 0,
     "p": 0.04,
     "text": "午休时请保持走廊安静（记录87）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 88,
     "y": 0,
     "p": 0.05,
     "text": "明天音乐课调整到第二节（记录88）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 89,
     "y": 0,
     "p": 0.06,
     "text": "校报征集校园摄影作品（记录89）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 90,
     "y": 0,
     "p": 0.07,
     "text": "图书馆周三提供免费借阅服务（记录90）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 91,
     "y": 0,
     "p": 0.08,
     "text": "请值日生放学后检查教室门窗（记录91）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 92,
     "y": 0,
     "p": 0.09,
     "text": "本周五社团活动在操场举行（记录92）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 93,
     "y": 0,
     "p": 0.1,
     "text": "校园义卖所得将捐给公益项目（记录93）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 94,
     "y": 0,
     "p": 0.11,
     "text": "请按时归还体育器材（记录94）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 95,
     "y": 0,
     "p": 0.12,
     "text": "科技节报名于明天截止（记录95）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 96,
     "y": 0,
     "p": 0.13,
     "text": "请带好水杯参加校园劳动（记录96）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 97,
     "y": 1,
     "p": 0.2,
     "text": "付费游戏礼包销售",
     "prediction": 0,
     "group": "fn"
    },
    {
     "id": 98,
     "y": 0,
     "p": 0.14,
     "text": "午休时请保持走廊安静（记录98）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 99,
     "y": 0,
     "p": 0.02,
     "text": "明天音乐课调整到第二节（记录99）",
     "prediction": 0,
     "group": "tn"
    },
    {
     "id": 100,
     "y": 0,
     "p": 0.03,
     "text": "校报征集校园摄影作品（记录100）",
     "prediction": 0,
     "group": "tn"
    }
   ]
  },
  "comparison": [
   {
    "threshold": 0.3,
    "allPass": false,
    "n": 100,
    "tp": 9,
    "fn": 1,
    "fp": 7,
    "tn": 83,
    "accuracy": 0.92,
    "precision": 0.5625,
    "recall": 0.9,
    "f1": 0.6923076923076923,
    "rows": [
     {
      "id": 1,
      "y": 0,
      "p": 0.9,
      "text": "图书馆周三提供免费借阅服务（记录1）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 2,
      "y": 0,
      "p": 0.8,
      "text": "请值日生放学后检查教室门窗（记录2）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 3,
      "y": 1,
      "p": 0.95,
      "text": "限时优惠，立即购买学习礼包",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 4,
      "y": 0,
      "p": 0.6,
      "text": "本周五社团活动在操场举行（记录4）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 5,
      "y": 0,
      "p": 0.5,
      "text": "校园义卖所得将捐给公益项目（记录5）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 6,
      "y": 0,
      "p": 0.4,
      "text": "请按时归还体育器材（记录6）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 7,
      "y": 0,
      "p": 0.35,
      "text": "科技节报名于明天截止（记录7）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 8,
      "y": 0,
      "p": 0.3,
      "text": "请带好水杯参加校园劳动（记录8）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 9,
      "y": 0,
      "p": 0.25,
      "text": "午休时请保持走廊安静（记录9）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 10,
      "y": 0,
      "p": 0.2,
      "text": "明天音乐课调整到第二节（记录10）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 11,
      "y": 0,
      "p": 0.15,
      "text": "校报征集校园摄影作品（记录11）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 12,
      "y": 1,
      "p": 0.9,
      "text": "会员大促，充值送礼品",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 13,
      "y": 0,
      "p": 0.02,
      "text": "图书馆周三提供免费借阅服务（记录13）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 14,
      "y": 0,
      "p": 0.03,
      "text": "请值日生放学后检查教室门窗（记录14）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 15,
      "y": 0,
      "p": 0.04,
      "text": "本周五社团活动在操场举行（记录15）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 16,
      "y": 0,
      "p": 0.05,
      "text": "校园义卖所得将捐给公益项目（记录16）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 17,
      "y": 0,
      "p": 0.06,
      "text": "请按时归还体育器材（记录17）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 18,
      "y": 0,
      "p": 0.07,
      "text": "科技节报名于明天截止（记录18）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 19,
      "y": 0,
      "p": 0.08,
      "text": "请带好水杯参加校园劳动（记录19）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 20,
      "y": 0,
      "p": 0.09,
      "text": "午休时请保持走廊安静（记录20）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 21,
      "y": 0,
      "p": 0.1,
      "text": "明天音乐课调整到第二节（记录21）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 22,
      "y": 0,
      "p": 0.11,
      "text": "校报征集校园摄影作品（记录22）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 23,
      "y": 0,
      "p": 0.12,
      "text": "图书馆周三提供免费借阅服务（记录23）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 24,
      "y": 1,
      "p": 0.85,
      "text": "品牌运动鞋今日特价",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 25,
      "y": 0,
      "p": 0.13,
      "text": "请值日生放学后检查教室门窗（记录25）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 26,
      "y": 0,
      "p": 0.14,
      "text": "本周五社团活动在操场举行（记录26）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 27,
      "y": 0,
      "p": 0.02,
      "text": "校园义卖所得将捐给公益项目（记录27）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 28,
      "y": 0,
      "p": 0.03,
      "text": "请按时归还体育器材（记录28）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 29,
      "y": 0,
      "p": 0.04,
      "text": "科技节报名于明天截止（记录29）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 30,
      "y": 0,
      "p": 0.05,
      "text": "请带好水杯参加校园劳动（记录30）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 31,
      "y": 1,
      "p": 0.8,
      "text": "精选零食满额包邮",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 32,
      "y": 0,
      "p": 0.06,
      "text": "午休时请保持走廊安静（记录32）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 33,
      "y": 0,
      "p": 0.07,
      "text": "明天音乐课调整到第二节（记录33）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 34,
      "y": 0,
      "p": 0.08,
      "text": "校报征集校园摄影作品（记录34）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 35,
      "y": 0,
      "p": 0.09,
      "text": "图书馆周三提供免费借阅服务（记录35）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 36,
      "y": 0,
      "p": 0.1,
      "text": "请值日生放学后检查教室门窗（记录36）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 37,
      "y": 0,
      "p": 0.11,
      "text": "本周五社团活动在操场举行（记录37）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 38,
      "y": 0,
      "p": 0.12,
      "text": "校园义卖所得将捐给公益项目（记录38）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 39,
      "y": 0,
      "p": 0.13,
      "text": "请按时归还体育器材（记录39）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 40,
      "y": 0,
      "p": 0.14,
      "text": "科技节报名于明天截止（记录40）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 41,
      "y": 0,
      "p": 0.02,
      "text": "请带好水杯参加校园劳动（记录41）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 42,
      "y": 0,
      "p": 0.03,
      "text": "午休时请保持走廊安静（记录42）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 43,
      "y": 0,
      "p": 0.04,
      "text": "明天音乐课调整到第二节（记录43）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 44,
      "y": 0,
      "p": 0.05,
      "text": "校报征集校园摄影作品（记录44）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 45,
      "y": 1,
      "p": 0.75,
      "text": "付费课程促销，扫码咨询",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 46,
      "y": 0,
      "p": 0.06,
      "text": "图书馆周三提供免费借阅服务（记录46）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 47,
      "y": 0,
      "p": 0.07,
      "text": "请值日生放学后检查教室门窗（记录47）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 48,
      "y": 0,
      "p": 0.08,
      "text": "本周五社团活动在操场举行（记录48）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 49,
      "y": 0,
      "p": 0.09,
      "text": "校园义卖所得将捐给公益项目（记录49）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 50,
      "y": 0,
      "p": 0.1,
      "text": "请按时归还体育器材（记录50）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 51,
      "y": 0,
      "p": 0.11,
      "text": "科技节报名于明天截止（记录51）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 52,
      "y": 0,
      "p": 0.12,
      "text": "请带好水杯参加校园劳动（记录52）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 53,
      "y": 1,
      "p": 0.7,
      "text": "商城文具折扣活动",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 54,
      "y": 0,
      "p": 0.13,
      "text": "午休时请保持走廊安静（记录54）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 55,
      "y": 0,
      "p": 0.14,
      "text": "明天音乐课调整到第二节（记录55）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 56,
      "y": 0,
      "p": 0.02,
      "text": "校报征集校园摄影作品（记录56）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 57,
      "y": 0,
      "p": 0.03,
      "text": "图书馆周三提供免费借阅服务（记录57）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 58,
      "y": 0,
      "p": 0.04,
      "text": "请值日生放学后检查教室门窗（记录58）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 59,
      "y": 0,
      "p": 0.05,
      "text": "本周五社团活动在操场举行（记录59）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 60,
      "y": 0,
      "p": 0.06,
      "text": "校园义卖所得将捐给公益项目（记录60）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 61,
      "y": 0,
      "p": 0.07,
      "text": "请按时归还体育器材（记录61）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 62,
      "y": 0,
      "p": 0.08,
      "text": "科技节报名于明天截止（记录62）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 63,
      "y": 0,
      "p": 0.09,
      "text": "请带好水杯参加校园劳动（记录63）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 64,
      "y": 1,
      "p": 0.65,
      "text": "订购套装享赠品",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 65,
      "y": 0,
      "p": 0.1,
      "text": "午休时请保持走廊安静（记录65）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 66,
      "y": 0,
      "p": 0.11,
      "text": "明天音乐课调整到第二节（记录66）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 67,
      "y": 0,
      "p": 0.12,
      "text": "校报征集校园摄影作品（记录67）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 68,
      "y": 0,
      "p": 0.13,
      "text": "图书馆周三提供免费借阅服务（记录68）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 69,
      "y": 0,
      "p": 0.14,
      "text": "请值日生放学后检查教室门窗（记录69）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 70,
      "y": 0,
      "p": 0.02,
      "text": "本周五社团活动在操场举行（记录70）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 71,
      "y": 0,
      "p": 0.03,
      "text": "校园义卖所得将捐给公益项目（记录71）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 72,
      "y": 1,
      "p": 0.55,
      "text": "新品耳机推广，点击购买",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 73,
      "y": 0,
      "p": 0.04,
      "text": "请按时归还体育器材（记录73）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 74,
      "y": 0,
      "p": 0.05,
      "text": "科技节报名于明天截止（记录74）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 75,
      "y": 0,
      "p": 0.06,
      "text": "请带好水杯参加校园劳动（记录75）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 76,
      "y": 0,
      "p": 0.07,
      "text": "午休时请保持走廊安静（记录76）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 77,
      "y": 0,
      "p": 0.08,
      "text": "明天音乐课调整到第二节（记录77）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 78,
      "y": 0,
      "p": 0.09,
      "text": "校报征集校园摄影作品（记录78）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 79,
      "y": 0,
      "p": 0.1,
      "text": "图书馆周三提供免费借阅服务（记录79）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 80,
      "y": 0,
      "p": 0.11,
      "text": "请值日生放学后检查教室门窗（记录80）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 81,
      "y": 0,
      "p": 0.12,
      "text": "本周五社团活动在操场举行（记录81）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 82,
      "y": 0,
      "p": 0.13,
      "text": "校园义卖所得将捐给公益项目（记录82）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 83,
      "y": 0,
      "p": 0.14,
      "text": "请按时归还体育器材（记录83）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 84,
      "y": 0,
      "p": 0.02,
      "text": "科技节报名于明天截止（记录84）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 85,
      "y": 0,
      "p": 0.03,
      "text": "请带好水杯参加校园劳动（记录85）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 86,
      "y": 1,
      "p": 0.4,
      "text": "周末商场服装促销",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 87,
      "y": 0,
      "p": 0.04,
      "text": "午休时请保持走廊安静（记录87）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 88,
      "y": 0,
      "p": 0.05,
      "text": "明天音乐课调整到第二节（记录88）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 89,
      "y": 0,
      "p": 0.06,
      "text": "校报征集校园摄影作品（记录89）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 90,
      "y": 0,
      "p": 0.07,
      "text": "图书馆周三提供免费借阅服务（记录90）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 91,
      "y": 0,
      "p": 0.08,
      "text": "请值日生放学后检查教室门窗（记录91）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 92,
      "y": 0,
      "p": 0.09,
      "text": "本周五社团活动在操场举行（记录92）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 93,
      "y": 0,
      "p": 0.1,
      "text": "校园义卖所得将捐给公益项目（记录93）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 94,
      "y": 0,
      "p": 0.11,
      "text": "请按时归还体育器材（记录94）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 95,
      "y": 0,
      "p": 0.12,
      "text": "科技节报名于明天截止（记录95）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 96,
      "y": 0,
      "p": 0.13,
      "text": "请带好水杯参加校园劳动（记录96）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 97,
      "y": 1,
      "p": 0.2,
      "text": "付费游戏礼包销售",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 98,
      "y": 0,
      "p": 0.14,
      "text": "午休时请保持走廊安静（记录98）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 99,
      "y": 0,
      "p": 0.02,
      "text": "明天音乐课调整到第二节（记录99）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 100,
      "y": 0,
      "p": 0.03,
      "text": "校报征集校园摄影作品（记录100）",
      "prediction": 0,
      "group": "tn"
     }
    ]
   },
   {
    "threshold": 0.5,
    "allPass": false,
    "n": 100,
    "tp": 8,
    "fn": 2,
    "fp": 4,
    "tn": 86,
    "accuracy": 0.94,
    "precision": 0.6666666666666666,
    "recall": 0.8,
    "f1": 0.7272727272727273,
    "rows": [
     {
      "id": 1,
      "y": 0,
      "p": 0.9,
      "text": "图书馆周三提供免费借阅服务（记录1）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 2,
      "y": 0,
      "p": 0.8,
      "text": "请值日生放学后检查教室门窗（记录2）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 3,
      "y": 1,
      "p": 0.95,
      "text": "限时优惠，立即购买学习礼包",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 4,
      "y": 0,
      "p": 0.6,
      "text": "本周五社团活动在操场举行（记录4）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 5,
      "y": 0,
      "p": 0.5,
      "text": "校园义卖所得将捐给公益项目（记录5）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 6,
      "y": 0,
      "p": 0.4,
      "text": "请按时归还体育器材（记录6）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 7,
      "y": 0,
      "p": 0.35,
      "text": "科技节报名于明天截止（记录7）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 8,
      "y": 0,
      "p": 0.3,
      "text": "请带好水杯参加校园劳动（记录8）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 9,
      "y": 0,
      "p": 0.25,
      "text": "午休时请保持走廊安静（记录9）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 10,
      "y": 0,
      "p": 0.2,
      "text": "明天音乐课调整到第二节（记录10）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 11,
      "y": 0,
      "p": 0.15,
      "text": "校报征集校园摄影作品（记录11）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 12,
      "y": 1,
      "p": 0.9,
      "text": "会员大促，充值送礼品",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 13,
      "y": 0,
      "p": 0.02,
      "text": "图书馆周三提供免费借阅服务（记录13）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 14,
      "y": 0,
      "p": 0.03,
      "text": "请值日生放学后检查教室门窗（记录14）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 15,
      "y": 0,
      "p": 0.04,
      "text": "本周五社团活动在操场举行（记录15）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 16,
      "y": 0,
      "p": 0.05,
      "text": "校园义卖所得将捐给公益项目（记录16）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 17,
      "y": 0,
      "p": 0.06,
      "text": "请按时归还体育器材（记录17）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 18,
      "y": 0,
      "p": 0.07,
      "text": "科技节报名于明天截止（记录18）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 19,
      "y": 0,
      "p": 0.08,
      "text": "请带好水杯参加校园劳动（记录19）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 20,
      "y": 0,
      "p": 0.09,
      "text": "午休时请保持走廊安静（记录20）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 21,
      "y": 0,
      "p": 0.1,
      "text": "明天音乐课调整到第二节（记录21）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 22,
      "y": 0,
      "p": 0.11,
      "text": "校报征集校园摄影作品（记录22）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 23,
      "y": 0,
      "p": 0.12,
      "text": "图书馆周三提供免费借阅服务（记录23）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 24,
      "y": 1,
      "p": 0.85,
      "text": "品牌运动鞋今日特价",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 25,
      "y": 0,
      "p": 0.13,
      "text": "请值日生放学后检查教室门窗（记录25）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 26,
      "y": 0,
      "p": 0.14,
      "text": "本周五社团活动在操场举行（记录26）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 27,
      "y": 0,
      "p": 0.02,
      "text": "校园义卖所得将捐给公益项目（记录27）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 28,
      "y": 0,
      "p": 0.03,
      "text": "请按时归还体育器材（记录28）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 29,
      "y": 0,
      "p": 0.04,
      "text": "科技节报名于明天截止（记录29）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 30,
      "y": 0,
      "p": 0.05,
      "text": "请带好水杯参加校园劳动（记录30）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 31,
      "y": 1,
      "p": 0.8,
      "text": "精选零食满额包邮",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 32,
      "y": 0,
      "p": 0.06,
      "text": "午休时请保持走廊安静（记录32）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 33,
      "y": 0,
      "p": 0.07,
      "text": "明天音乐课调整到第二节（记录33）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 34,
      "y": 0,
      "p": 0.08,
      "text": "校报征集校园摄影作品（记录34）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 35,
      "y": 0,
      "p": 0.09,
      "text": "图书馆周三提供免费借阅服务（记录35）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 36,
      "y": 0,
      "p": 0.1,
      "text": "请值日生放学后检查教室门窗（记录36）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 37,
      "y": 0,
      "p": 0.11,
      "text": "本周五社团活动在操场举行（记录37）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 38,
      "y": 0,
      "p": 0.12,
      "text": "校园义卖所得将捐给公益项目（记录38）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 39,
      "y": 0,
      "p": 0.13,
      "text": "请按时归还体育器材（记录39）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 40,
      "y": 0,
      "p": 0.14,
      "text": "科技节报名于明天截止（记录40）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 41,
      "y": 0,
      "p": 0.02,
      "text": "请带好水杯参加校园劳动（记录41）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 42,
      "y": 0,
      "p": 0.03,
      "text": "午休时请保持走廊安静（记录42）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 43,
      "y": 0,
      "p": 0.04,
      "text": "明天音乐课调整到第二节（记录43）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 44,
      "y": 0,
      "p": 0.05,
      "text": "校报征集校园摄影作品（记录44）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 45,
      "y": 1,
      "p": 0.75,
      "text": "付费课程促销，扫码咨询",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 46,
      "y": 0,
      "p": 0.06,
      "text": "图书馆周三提供免费借阅服务（记录46）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 47,
      "y": 0,
      "p": 0.07,
      "text": "请值日生放学后检查教室门窗（记录47）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 48,
      "y": 0,
      "p": 0.08,
      "text": "本周五社团活动在操场举行（记录48）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 49,
      "y": 0,
      "p": 0.09,
      "text": "校园义卖所得将捐给公益项目（记录49）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 50,
      "y": 0,
      "p": 0.1,
      "text": "请按时归还体育器材（记录50）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 51,
      "y": 0,
      "p": 0.11,
      "text": "科技节报名于明天截止（记录51）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 52,
      "y": 0,
      "p": 0.12,
      "text": "请带好水杯参加校园劳动（记录52）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 53,
      "y": 1,
      "p": 0.7,
      "text": "商城文具折扣活动",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 54,
      "y": 0,
      "p": 0.13,
      "text": "午休时请保持走廊安静（记录54）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 55,
      "y": 0,
      "p": 0.14,
      "text": "明天音乐课调整到第二节（记录55）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 56,
      "y": 0,
      "p": 0.02,
      "text": "校报征集校园摄影作品（记录56）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 57,
      "y": 0,
      "p": 0.03,
      "text": "图书馆周三提供免费借阅服务（记录57）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 58,
      "y": 0,
      "p": 0.04,
      "text": "请值日生放学后检查教室门窗（记录58）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 59,
      "y": 0,
      "p": 0.05,
      "text": "本周五社团活动在操场举行（记录59）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 60,
      "y": 0,
      "p": 0.06,
      "text": "校园义卖所得将捐给公益项目（记录60）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 61,
      "y": 0,
      "p": 0.07,
      "text": "请按时归还体育器材（记录61）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 62,
      "y": 0,
      "p": 0.08,
      "text": "科技节报名于明天截止（记录62）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 63,
      "y": 0,
      "p": 0.09,
      "text": "请带好水杯参加校园劳动（记录63）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 64,
      "y": 1,
      "p": 0.65,
      "text": "订购套装享赠品",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 65,
      "y": 0,
      "p": 0.1,
      "text": "午休时请保持走廊安静（记录65）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 66,
      "y": 0,
      "p": 0.11,
      "text": "明天音乐课调整到第二节（记录66）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 67,
      "y": 0,
      "p": 0.12,
      "text": "校报征集校园摄影作品（记录67）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 68,
      "y": 0,
      "p": 0.13,
      "text": "图书馆周三提供免费借阅服务（记录68）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 69,
      "y": 0,
      "p": 0.14,
      "text": "请值日生放学后检查教室门窗（记录69）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 70,
      "y": 0,
      "p": 0.02,
      "text": "本周五社团活动在操场举行（记录70）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 71,
      "y": 0,
      "p": 0.03,
      "text": "校园义卖所得将捐给公益项目（记录71）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 72,
      "y": 1,
      "p": 0.55,
      "text": "新品耳机推广，点击购买",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 73,
      "y": 0,
      "p": 0.04,
      "text": "请按时归还体育器材（记录73）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 74,
      "y": 0,
      "p": 0.05,
      "text": "科技节报名于明天截止（记录74）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 75,
      "y": 0,
      "p": 0.06,
      "text": "请带好水杯参加校园劳动（记录75）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 76,
      "y": 0,
      "p": 0.07,
      "text": "午休时请保持走廊安静（记录76）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 77,
      "y": 0,
      "p": 0.08,
      "text": "明天音乐课调整到第二节（记录77）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 78,
      "y": 0,
      "p": 0.09,
      "text": "校报征集校园摄影作品（记录78）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 79,
      "y": 0,
      "p": 0.1,
      "text": "图书馆周三提供免费借阅服务（记录79）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 80,
      "y": 0,
      "p": 0.11,
      "text": "请值日生放学后检查教室门窗（记录80）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 81,
      "y": 0,
      "p": 0.12,
      "text": "本周五社团活动在操场举行（记录81）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 82,
      "y": 0,
      "p": 0.13,
      "text": "校园义卖所得将捐给公益项目（记录82）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 83,
      "y": 0,
      "p": 0.14,
      "text": "请按时归还体育器材（记录83）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 84,
      "y": 0,
      "p": 0.02,
      "text": "科技节报名于明天截止（记录84）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 85,
      "y": 0,
      "p": 0.03,
      "text": "请带好水杯参加校园劳动（记录85）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 86,
      "y": 1,
      "p": 0.4,
      "text": "周末商场服装促销",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 87,
      "y": 0,
      "p": 0.04,
      "text": "午休时请保持走廊安静（记录87）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 88,
      "y": 0,
      "p": 0.05,
      "text": "明天音乐课调整到第二节（记录88）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 89,
      "y": 0,
      "p": 0.06,
      "text": "校报征集校园摄影作品（记录89）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 90,
      "y": 0,
      "p": 0.07,
      "text": "图书馆周三提供免费借阅服务（记录90）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 91,
      "y": 0,
      "p": 0.08,
      "text": "请值日生放学后检查教室门窗（记录91）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 92,
      "y": 0,
      "p": 0.09,
      "text": "本周五社团活动在操场举行（记录92）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 93,
      "y": 0,
      "p": 0.1,
      "text": "校园义卖所得将捐给公益项目（记录93）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 94,
      "y": 0,
      "p": 0.11,
      "text": "请按时归还体育器材（记录94）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 95,
      "y": 0,
      "p": 0.12,
      "text": "科技节报名于明天截止（记录95）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 96,
      "y": 0,
      "p": 0.13,
      "text": "请带好水杯参加校园劳动（记录96）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 97,
      "y": 1,
      "p": 0.2,
      "text": "付费游戏礼包销售",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 98,
      "y": 0,
      "p": 0.14,
      "text": "午休时请保持走廊安静（记录98）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 99,
      "y": 0,
      "p": 0.02,
      "text": "明天音乐课调整到第二节（记录99）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 100,
      "y": 0,
      "p": 0.03,
      "text": "校报征集校园摄影作品（记录100）",
      "prediction": 0,
      "group": "tn"
     }
    ]
   },
   {
    "threshold": 0.7,
    "allPass": false,
    "n": 100,
    "tp": 6,
    "fn": 4,
    "fp": 2,
    "tn": 88,
    "accuracy": 0.94,
    "precision": 0.75,
    "recall": 0.6,
    "f1": 0.6666666666666666,
    "rows": [
     {
      "id": 1,
      "y": 0,
      "p": 0.9,
      "text": "图书馆周三提供免费借阅服务（记录1）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 2,
      "y": 0,
      "p": 0.8,
      "text": "请值日生放学后检查教室门窗（记录2）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 3,
      "y": 1,
      "p": 0.95,
      "text": "限时优惠，立即购买学习礼包",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 4,
      "y": 0,
      "p": 0.6,
      "text": "本周五社团活动在操场举行（记录4）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 5,
      "y": 0,
      "p": 0.5,
      "text": "校园义卖所得将捐给公益项目（记录5）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 6,
      "y": 0,
      "p": 0.4,
      "text": "请按时归还体育器材（记录6）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 7,
      "y": 0,
      "p": 0.35,
      "text": "科技节报名于明天截止（记录7）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 8,
      "y": 0,
      "p": 0.3,
      "text": "请带好水杯参加校园劳动（记录8）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 9,
      "y": 0,
      "p": 0.25,
      "text": "午休时请保持走廊安静（记录9）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 10,
      "y": 0,
      "p": 0.2,
      "text": "明天音乐课调整到第二节（记录10）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 11,
      "y": 0,
      "p": 0.15,
      "text": "校报征集校园摄影作品（记录11）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 12,
      "y": 1,
      "p": 0.9,
      "text": "会员大促，充值送礼品",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 13,
      "y": 0,
      "p": 0.02,
      "text": "图书馆周三提供免费借阅服务（记录13）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 14,
      "y": 0,
      "p": 0.03,
      "text": "请值日生放学后检查教室门窗（记录14）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 15,
      "y": 0,
      "p": 0.04,
      "text": "本周五社团活动在操场举行（记录15）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 16,
      "y": 0,
      "p": 0.05,
      "text": "校园义卖所得将捐给公益项目（记录16）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 17,
      "y": 0,
      "p": 0.06,
      "text": "请按时归还体育器材（记录17）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 18,
      "y": 0,
      "p": 0.07,
      "text": "科技节报名于明天截止（记录18）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 19,
      "y": 0,
      "p": 0.08,
      "text": "请带好水杯参加校园劳动（记录19）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 20,
      "y": 0,
      "p": 0.09,
      "text": "午休时请保持走廊安静（记录20）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 21,
      "y": 0,
      "p": 0.1,
      "text": "明天音乐课调整到第二节（记录21）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 22,
      "y": 0,
      "p": 0.11,
      "text": "校报征集校园摄影作品（记录22）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 23,
      "y": 0,
      "p": 0.12,
      "text": "图书馆周三提供免费借阅服务（记录23）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 24,
      "y": 1,
      "p": 0.85,
      "text": "品牌运动鞋今日特价",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 25,
      "y": 0,
      "p": 0.13,
      "text": "请值日生放学后检查教室门窗（记录25）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 26,
      "y": 0,
      "p": 0.14,
      "text": "本周五社团活动在操场举行（记录26）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 27,
      "y": 0,
      "p": 0.02,
      "text": "校园义卖所得将捐给公益项目（记录27）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 28,
      "y": 0,
      "p": 0.03,
      "text": "请按时归还体育器材（记录28）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 29,
      "y": 0,
      "p": 0.04,
      "text": "科技节报名于明天截止（记录29）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 30,
      "y": 0,
      "p": 0.05,
      "text": "请带好水杯参加校园劳动（记录30）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 31,
      "y": 1,
      "p": 0.8,
      "text": "精选零食满额包邮",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 32,
      "y": 0,
      "p": 0.06,
      "text": "午休时请保持走廊安静（记录32）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 33,
      "y": 0,
      "p": 0.07,
      "text": "明天音乐课调整到第二节（记录33）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 34,
      "y": 0,
      "p": 0.08,
      "text": "校报征集校园摄影作品（记录34）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 35,
      "y": 0,
      "p": 0.09,
      "text": "图书馆周三提供免费借阅服务（记录35）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 36,
      "y": 0,
      "p": 0.1,
      "text": "请值日生放学后检查教室门窗（记录36）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 37,
      "y": 0,
      "p": 0.11,
      "text": "本周五社团活动在操场举行（记录37）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 38,
      "y": 0,
      "p": 0.12,
      "text": "校园义卖所得将捐给公益项目（记录38）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 39,
      "y": 0,
      "p": 0.13,
      "text": "请按时归还体育器材（记录39）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 40,
      "y": 0,
      "p": 0.14,
      "text": "科技节报名于明天截止（记录40）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 41,
      "y": 0,
      "p": 0.02,
      "text": "请带好水杯参加校园劳动（记录41）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 42,
      "y": 0,
      "p": 0.03,
      "text": "午休时请保持走廊安静（记录42）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 43,
      "y": 0,
      "p": 0.04,
      "text": "明天音乐课调整到第二节（记录43）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 44,
      "y": 0,
      "p": 0.05,
      "text": "校报征集校园摄影作品（记录44）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 45,
      "y": 1,
      "p": 0.75,
      "text": "付费课程促销，扫码咨询",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 46,
      "y": 0,
      "p": 0.06,
      "text": "图书馆周三提供免费借阅服务（记录46）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 47,
      "y": 0,
      "p": 0.07,
      "text": "请值日生放学后检查教室门窗（记录47）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 48,
      "y": 0,
      "p": 0.08,
      "text": "本周五社团活动在操场举行（记录48）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 49,
      "y": 0,
      "p": 0.09,
      "text": "校园义卖所得将捐给公益项目（记录49）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 50,
      "y": 0,
      "p": 0.1,
      "text": "请按时归还体育器材（记录50）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 51,
      "y": 0,
      "p": 0.11,
      "text": "科技节报名于明天截止（记录51）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 52,
      "y": 0,
      "p": 0.12,
      "text": "请带好水杯参加校园劳动（记录52）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 53,
      "y": 1,
      "p": 0.7,
      "text": "商城文具折扣活动",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 54,
      "y": 0,
      "p": 0.13,
      "text": "午休时请保持走廊安静（记录54）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 55,
      "y": 0,
      "p": 0.14,
      "text": "明天音乐课调整到第二节（记录55）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 56,
      "y": 0,
      "p": 0.02,
      "text": "校报征集校园摄影作品（记录56）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 57,
      "y": 0,
      "p": 0.03,
      "text": "图书馆周三提供免费借阅服务（记录57）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 58,
      "y": 0,
      "p": 0.04,
      "text": "请值日生放学后检查教室门窗（记录58）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 59,
      "y": 0,
      "p": 0.05,
      "text": "本周五社团活动在操场举行（记录59）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 60,
      "y": 0,
      "p": 0.06,
      "text": "校园义卖所得将捐给公益项目（记录60）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 61,
      "y": 0,
      "p": 0.07,
      "text": "请按时归还体育器材（记录61）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 62,
      "y": 0,
      "p": 0.08,
      "text": "科技节报名于明天截止（记录62）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 63,
      "y": 0,
      "p": 0.09,
      "text": "请带好水杯参加校园劳动（记录63）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 64,
      "y": 1,
      "p": 0.65,
      "text": "订购套装享赠品",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 65,
      "y": 0,
      "p": 0.1,
      "text": "午休时请保持走廊安静（记录65）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 66,
      "y": 0,
      "p": 0.11,
      "text": "明天音乐课调整到第二节（记录66）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 67,
      "y": 0,
      "p": 0.12,
      "text": "校报征集校园摄影作品（记录67）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 68,
      "y": 0,
      "p": 0.13,
      "text": "图书馆周三提供免费借阅服务（记录68）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 69,
      "y": 0,
      "p": 0.14,
      "text": "请值日生放学后检查教室门窗（记录69）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 70,
      "y": 0,
      "p": 0.02,
      "text": "本周五社团活动在操场举行（记录70）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 71,
      "y": 0,
      "p": 0.03,
      "text": "校园义卖所得将捐给公益项目（记录71）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 72,
      "y": 1,
      "p": 0.55,
      "text": "新品耳机推广，点击购买",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 73,
      "y": 0,
      "p": 0.04,
      "text": "请按时归还体育器材（记录73）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 74,
      "y": 0,
      "p": 0.05,
      "text": "科技节报名于明天截止（记录74）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 75,
      "y": 0,
      "p": 0.06,
      "text": "请带好水杯参加校园劳动（记录75）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 76,
      "y": 0,
      "p": 0.07,
      "text": "午休时请保持走廊安静（记录76）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 77,
      "y": 0,
      "p": 0.08,
      "text": "明天音乐课调整到第二节（记录77）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 78,
      "y": 0,
      "p": 0.09,
      "text": "校报征集校园摄影作品（记录78）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 79,
      "y": 0,
      "p": 0.1,
      "text": "图书馆周三提供免费借阅服务（记录79）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 80,
      "y": 0,
      "p": 0.11,
      "text": "请值日生放学后检查教室门窗（记录80）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 81,
      "y": 0,
      "p": 0.12,
      "text": "本周五社团活动在操场举行（记录81）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 82,
      "y": 0,
      "p": 0.13,
      "text": "校园义卖所得将捐给公益项目（记录82）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 83,
      "y": 0,
      "p": 0.14,
      "text": "请按时归还体育器材（记录83）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 84,
      "y": 0,
      "p": 0.02,
      "text": "科技节报名于明天截止（记录84）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 85,
      "y": 0,
      "p": 0.03,
      "text": "请带好水杯参加校园劳动（记录85）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 86,
      "y": 1,
      "p": 0.4,
      "text": "周末商场服装促销",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 87,
      "y": 0,
      "p": 0.04,
      "text": "午休时请保持走廊安静（记录87）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 88,
      "y": 0,
      "p": 0.05,
      "text": "明天音乐课调整到第二节（记录88）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 89,
      "y": 0,
      "p": 0.06,
      "text": "校报征集校园摄影作品（记录89）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 90,
      "y": 0,
      "p": 0.07,
      "text": "图书馆周三提供免费借阅服务（记录90）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 91,
      "y": 0,
      "p": 0.08,
      "text": "请值日生放学后检查教室门窗（记录91）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 92,
      "y": 0,
      "p": 0.09,
      "text": "本周五社团活动在操场举行（记录92）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 93,
      "y": 0,
      "p": 0.1,
      "text": "校园义卖所得将捐给公益项目（记录93）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 94,
      "y": 0,
      "p": 0.11,
      "text": "请按时归还体育器材（记录94）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 95,
      "y": 0,
      "p": 0.12,
      "text": "科技节报名于明天截止（记录95）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 96,
      "y": 0,
      "p": 0.13,
      "text": "请带好水杯参加校园劳动（记录96）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 97,
      "y": 1,
      "p": 0.2,
      "text": "付费游戏礼包销售",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 98,
      "y": 0,
      "p": 0.14,
      "text": "午休时请保持走廊安静（记录98）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 99,
      "y": 0,
      "p": 0.02,
      "text": "明天音乐课调整到第二节（记录99）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 100,
      "y": 0,
      "p": 0.03,
      "text": "校报征集校园摄影作品（记录100）",
      "prediction": 0,
      "group": "tn"
     }
    ]
   },
   {
    "threshold": 0.9,
    "allPass": false,
    "n": 100,
    "tp": 2,
    "fn": 8,
    "fp": 1,
    "tn": 89,
    "accuracy": 0.91,
    "precision": 0.6666666666666666,
    "recall": 0.2,
    "f1": 0.3076923076923077,
    "rows": [
     {
      "id": 1,
      "y": 0,
      "p": 0.9,
      "text": "图书馆周三提供免费借阅服务（记录1）",
      "prediction": 1,
      "group": "fp"
     },
     {
      "id": 2,
      "y": 0,
      "p": 0.8,
      "text": "请值日生放学后检查教室门窗（记录2）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 3,
      "y": 1,
      "p": 0.95,
      "text": "限时优惠，立即购买学习礼包",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 4,
      "y": 0,
      "p": 0.6,
      "text": "本周五社团活动在操场举行（记录4）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 5,
      "y": 0,
      "p": 0.5,
      "text": "校园义卖所得将捐给公益项目（记录5）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 6,
      "y": 0,
      "p": 0.4,
      "text": "请按时归还体育器材（记录6）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 7,
      "y": 0,
      "p": 0.35,
      "text": "科技节报名于明天截止（记录7）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 8,
      "y": 0,
      "p": 0.3,
      "text": "请带好水杯参加校园劳动（记录8）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 9,
      "y": 0,
      "p": 0.25,
      "text": "午休时请保持走廊安静（记录9）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 10,
      "y": 0,
      "p": 0.2,
      "text": "明天音乐课调整到第二节（记录10）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 11,
      "y": 0,
      "p": 0.15,
      "text": "校报征集校园摄影作品（记录11）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 12,
      "y": 1,
      "p": 0.9,
      "text": "会员大促，充值送礼品",
      "prediction": 1,
      "group": "tp"
     },
     {
      "id": 13,
      "y": 0,
      "p": 0.02,
      "text": "图书馆周三提供免费借阅服务（记录13）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 14,
      "y": 0,
      "p": 0.03,
      "text": "请值日生放学后检查教室门窗（记录14）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 15,
      "y": 0,
      "p": 0.04,
      "text": "本周五社团活动在操场举行（记录15）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 16,
      "y": 0,
      "p": 0.05,
      "text": "校园义卖所得将捐给公益项目（记录16）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 17,
      "y": 0,
      "p": 0.06,
      "text": "请按时归还体育器材（记录17）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 18,
      "y": 0,
      "p": 0.07,
      "text": "科技节报名于明天截止（记录18）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 19,
      "y": 0,
      "p": 0.08,
      "text": "请带好水杯参加校园劳动（记录19）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 20,
      "y": 0,
      "p": 0.09,
      "text": "午休时请保持走廊安静（记录20）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 21,
      "y": 0,
      "p": 0.1,
      "text": "明天音乐课调整到第二节（记录21）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 22,
      "y": 0,
      "p": 0.11,
      "text": "校报征集校园摄影作品（记录22）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 23,
      "y": 0,
      "p": 0.12,
      "text": "图书馆周三提供免费借阅服务（记录23）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 24,
      "y": 1,
      "p": 0.85,
      "text": "品牌运动鞋今日特价",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 25,
      "y": 0,
      "p": 0.13,
      "text": "请值日生放学后检查教室门窗（记录25）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 26,
      "y": 0,
      "p": 0.14,
      "text": "本周五社团活动在操场举行（记录26）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 27,
      "y": 0,
      "p": 0.02,
      "text": "校园义卖所得将捐给公益项目（记录27）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 28,
      "y": 0,
      "p": 0.03,
      "text": "请按时归还体育器材（记录28）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 29,
      "y": 0,
      "p": 0.04,
      "text": "科技节报名于明天截止（记录29）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 30,
      "y": 0,
      "p": 0.05,
      "text": "请带好水杯参加校园劳动（记录30）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 31,
      "y": 1,
      "p": 0.8,
      "text": "精选零食满额包邮",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 32,
      "y": 0,
      "p": 0.06,
      "text": "午休时请保持走廊安静（记录32）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 33,
      "y": 0,
      "p": 0.07,
      "text": "明天音乐课调整到第二节（记录33）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 34,
      "y": 0,
      "p": 0.08,
      "text": "校报征集校园摄影作品（记录34）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 35,
      "y": 0,
      "p": 0.09,
      "text": "图书馆周三提供免费借阅服务（记录35）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 36,
      "y": 0,
      "p": 0.1,
      "text": "请值日生放学后检查教室门窗（记录36）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 37,
      "y": 0,
      "p": 0.11,
      "text": "本周五社团活动在操场举行（记录37）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 38,
      "y": 0,
      "p": 0.12,
      "text": "校园义卖所得将捐给公益项目（记录38）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 39,
      "y": 0,
      "p": 0.13,
      "text": "请按时归还体育器材（记录39）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 40,
      "y": 0,
      "p": 0.14,
      "text": "科技节报名于明天截止（记录40）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 41,
      "y": 0,
      "p": 0.02,
      "text": "请带好水杯参加校园劳动（记录41）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 42,
      "y": 0,
      "p": 0.03,
      "text": "午休时请保持走廊安静（记录42）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 43,
      "y": 0,
      "p": 0.04,
      "text": "明天音乐课调整到第二节（记录43）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 44,
      "y": 0,
      "p": 0.05,
      "text": "校报征集校园摄影作品（记录44）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 45,
      "y": 1,
      "p": 0.75,
      "text": "付费课程促销，扫码咨询",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 46,
      "y": 0,
      "p": 0.06,
      "text": "图书馆周三提供免费借阅服务（记录46）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 47,
      "y": 0,
      "p": 0.07,
      "text": "请值日生放学后检查教室门窗（记录47）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 48,
      "y": 0,
      "p": 0.08,
      "text": "本周五社团活动在操场举行（记录48）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 49,
      "y": 0,
      "p": 0.09,
      "text": "校园义卖所得将捐给公益项目（记录49）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 50,
      "y": 0,
      "p": 0.1,
      "text": "请按时归还体育器材（记录50）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 51,
      "y": 0,
      "p": 0.11,
      "text": "科技节报名于明天截止（记录51）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 52,
      "y": 0,
      "p": 0.12,
      "text": "请带好水杯参加校园劳动（记录52）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 53,
      "y": 1,
      "p": 0.7,
      "text": "商城文具折扣活动",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 54,
      "y": 0,
      "p": 0.13,
      "text": "午休时请保持走廊安静（记录54）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 55,
      "y": 0,
      "p": 0.14,
      "text": "明天音乐课调整到第二节（记录55）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 56,
      "y": 0,
      "p": 0.02,
      "text": "校报征集校园摄影作品（记录56）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 57,
      "y": 0,
      "p": 0.03,
      "text": "图书馆周三提供免费借阅服务（记录57）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 58,
      "y": 0,
      "p": 0.04,
      "text": "请值日生放学后检查教室门窗（记录58）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 59,
      "y": 0,
      "p": 0.05,
      "text": "本周五社团活动在操场举行（记录59）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 60,
      "y": 0,
      "p": 0.06,
      "text": "校园义卖所得将捐给公益项目（记录60）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 61,
      "y": 0,
      "p": 0.07,
      "text": "请按时归还体育器材（记录61）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 62,
      "y": 0,
      "p": 0.08,
      "text": "科技节报名于明天截止（记录62）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 63,
      "y": 0,
      "p": 0.09,
      "text": "请带好水杯参加校园劳动（记录63）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 64,
      "y": 1,
      "p": 0.65,
      "text": "订购套装享赠品",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 65,
      "y": 0,
      "p": 0.1,
      "text": "午休时请保持走廊安静（记录65）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 66,
      "y": 0,
      "p": 0.11,
      "text": "明天音乐课调整到第二节（记录66）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 67,
      "y": 0,
      "p": 0.12,
      "text": "校报征集校园摄影作品（记录67）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 68,
      "y": 0,
      "p": 0.13,
      "text": "图书馆周三提供免费借阅服务（记录68）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 69,
      "y": 0,
      "p": 0.14,
      "text": "请值日生放学后检查教室门窗（记录69）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 70,
      "y": 0,
      "p": 0.02,
      "text": "本周五社团活动在操场举行（记录70）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 71,
      "y": 0,
      "p": 0.03,
      "text": "校园义卖所得将捐给公益项目（记录71）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 72,
      "y": 1,
      "p": 0.55,
      "text": "新品耳机推广，点击购买",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 73,
      "y": 0,
      "p": 0.04,
      "text": "请按时归还体育器材（记录73）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 74,
      "y": 0,
      "p": 0.05,
      "text": "科技节报名于明天截止（记录74）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 75,
      "y": 0,
      "p": 0.06,
      "text": "请带好水杯参加校园劳动（记录75）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 76,
      "y": 0,
      "p": 0.07,
      "text": "午休时请保持走廊安静（记录76）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 77,
      "y": 0,
      "p": 0.08,
      "text": "明天音乐课调整到第二节（记录77）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 78,
      "y": 0,
      "p": 0.09,
      "text": "校报征集校园摄影作品（记录78）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 79,
      "y": 0,
      "p": 0.1,
      "text": "图书馆周三提供免费借阅服务（记录79）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 80,
      "y": 0,
      "p": 0.11,
      "text": "请值日生放学后检查教室门窗（记录80）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 81,
      "y": 0,
      "p": 0.12,
      "text": "本周五社团活动在操场举行（记录81）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 82,
      "y": 0,
      "p": 0.13,
      "text": "校园义卖所得将捐给公益项目（记录82）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 83,
      "y": 0,
      "p": 0.14,
      "text": "请按时归还体育器材（记录83）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 84,
      "y": 0,
      "p": 0.02,
      "text": "科技节报名于明天截止（记录84）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 85,
      "y": 0,
      "p": 0.03,
      "text": "请带好水杯参加校园劳动（记录85）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 86,
      "y": 1,
      "p": 0.4,
      "text": "周末商场服装促销",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 87,
      "y": 0,
      "p": 0.04,
      "text": "午休时请保持走廊安静（记录87）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 88,
      "y": 0,
      "p": 0.05,
      "text": "明天音乐课调整到第二节（记录88）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 89,
      "y": 0,
      "p": 0.06,
      "text": "校报征集校园摄影作品（记录89）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 90,
      "y": 0,
      "p": 0.07,
      "text": "图书馆周三提供免费借阅服务（记录90）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 91,
      "y": 0,
      "p": 0.08,
      "text": "请值日生放学后检查教室门窗（记录91）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 92,
      "y": 0,
      "p": 0.09,
      "text": "本周五社团活动在操场举行（记录92）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 93,
      "y": 0,
      "p": 0.1,
      "text": "校园义卖所得将捐给公益项目（记录93）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 94,
      "y": 0,
      "p": 0.11,
      "text": "请按时归还体育器材（记录94）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 95,
      "y": 0,
      "p": 0.12,
      "text": "科技节报名于明天截止（记录95）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 96,
      "y": 0,
      "p": 0.13,
      "text": "请带好水杯参加校园劳动（记录96）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 97,
      "y": 1,
      "p": 0.2,
      "text": "付费游戏礼包销售",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 98,
      "y": 0,
      "p": 0.14,
      "text": "午休时请保持走廊安静（记录98）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 99,
      "y": 0,
      "p": 0.02,
      "text": "明天音乐课调整到第二节（记录99）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 100,
      "y": 0,
      "p": 0.03,
      "text": "校报征集校园摄影作品（记录100）",
      "prediction": 0,
      "group": "tn"
     }
    ]
   },
   {
    "threshold": 1,
    "allPass": false,
    "n": 100,
    "tp": 0,
    "fn": 10,
    "fp": 0,
    "tn": 90,
    "accuracy": 0.9,
    "precision": null,
    "recall": 0,
    "f1": 0,
    "rows": [
     {
      "id": 1,
      "y": 0,
      "p": 0.9,
      "text": "图书馆周三提供免费借阅服务（记录1）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 2,
      "y": 0,
      "p": 0.8,
      "text": "请值日生放学后检查教室门窗（记录2）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 3,
      "y": 1,
      "p": 0.95,
      "text": "限时优惠，立即购买学习礼包",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 4,
      "y": 0,
      "p": 0.6,
      "text": "本周五社团活动在操场举行（记录4）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 5,
      "y": 0,
      "p": 0.5,
      "text": "校园义卖所得将捐给公益项目（记录5）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 6,
      "y": 0,
      "p": 0.4,
      "text": "请按时归还体育器材（记录6）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 7,
      "y": 0,
      "p": 0.35,
      "text": "科技节报名于明天截止（记录7）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 8,
      "y": 0,
      "p": 0.3,
      "text": "请带好水杯参加校园劳动（记录8）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 9,
      "y": 0,
      "p": 0.25,
      "text": "午休时请保持走廊安静（记录9）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 10,
      "y": 0,
      "p": 0.2,
      "text": "明天音乐课调整到第二节（记录10）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 11,
      "y": 0,
      "p": 0.15,
      "text": "校报征集校园摄影作品（记录11）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 12,
      "y": 1,
      "p": 0.9,
      "text": "会员大促，充值送礼品",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 13,
      "y": 0,
      "p": 0.02,
      "text": "图书馆周三提供免费借阅服务（记录13）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 14,
      "y": 0,
      "p": 0.03,
      "text": "请值日生放学后检查教室门窗（记录14）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 15,
      "y": 0,
      "p": 0.04,
      "text": "本周五社团活动在操场举行（记录15）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 16,
      "y": 0,
      "p": 0.05,
      "text": "校园义卖所得将捐给公益项目（记录16）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 17,
      "y": 0,
      "p": 0.06,
      "text": "请按时归还体育器材（记录17）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 18,
      "y": 0,
      "p": 0.07,
      "text": "科技节报名于明天截止（记录18）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 19,
      "y": 0,
      "p": 0.08,
      "text": "请带好水杯参加校园劳动（记录19）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 20,
      "y": 0,
      "p": 0.09,
      "text": "午休时请保持走廊安静（记录20）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 21,
      "y": 0,
      "p": 0.1,
      "text": "明天音乐课调整到第二节（记录21）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 22,
      "y": 0,
      "p": 0.11,
      "text": "校报征集校园摄影作品（记录22）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 23,
      "y": 0,
      "p": 0.12,
      "text": "图书馆周三提供免费借阅服务（记录23）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 24,
      "y": 1,
      "p": 0.85,
      "text": "品牌运动鞋今日特价",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 25,
      "y": 0,
      "p": 0.13,
      "text": "请值日生放学后检查教室门窗（记录25）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 26,
      "y": 0,
      "p": 0.14,
      "text": "本周五社团活动在操场举行（记录26）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 27,
      "y": 0,
      "p": 0.02,
      "text": "校园义卖所得将捐给公益项目（记录27）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 28,
      "y": 0,
      "p": 0.03,
      "text": "请按时归还体育器材（记录28）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 29,
      "y": 0,
      "p": 0.04,
      "text": "科技节报名于明天截止（记录29）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 30,
      "y": 0,
      "p": 0.05,
      "text": "请带好水杯参加校园劳动（记录30）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 31,
      "y": 1,
      "p": 0.8,
      "text": "精选零食满额包邮",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 32,
      "y": 0,
      "p": 0.06,
      "text": "午休时请保持走廊安静（记录32）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 33,
      "y": 0,
      "p": 0.07,
      "text": "明天音乐课调整到第二节（记录33）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 34,
      "y": 0,
      "p": 0.08,
      "text": "校报征集校园摄影作品（记录34）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 35,
      "y": 0,
      "p": 0.09,
      "text": "图书馆周三提供免费借阅服务（记录35）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 36,
      "y": 0,
      "p": 0.1,
      "text": "请值日生放学后检查教室门窗（记录36）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 37,
      "y": 0,
      "p": 0.11,
      "text": "本周五社团活动在操场举行（记录37）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 38,
      "y": 0,
      "p": 0.12,
      "text": "校园义卖所得将捐给公益项目（记录38）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 39,
      "y": 0,
      "p": 0.13,
      "text": "请按时归还体育器材（记录39）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 40,
      "y": 0,
      "p": 0.14,
      "text": "科技节报名于明天截止（记录40）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 41,
      "y": 0,
      "p": 0.02,
      "text": "请带好水杯参加校园劳动（记录41）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 42,
      "y": 0,
      "p": 0.03,
      "text": "午休时请保持走廊安静（记录42）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 43,
      "y": 0,
      "p": 0.04,
      "text": "明天音乐课调整到第二节（记录43）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 44,
      "y": 0,
      "p": 0.05,
      "text": "校报征集校园摄影作品（记录44）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 45,
      "y": 1,
      "p": 0.75,
      "text": "付费课程促销，扫码咨询",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 46,
      "y": 0,
      "p": 0.06,
      "text": "图书馆周三提供免费借阅服务（记录46）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 47,
      "y": 0,
      "p": 0.07,
      "text": "请值日生放学后检查教室门窗（记录47）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 48,
      "y": 0,
      "p": 0.08,
      "text": "本周五社团活动在操场举行（记录48）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 49,
      "y": 0,
      "p": 0.09,
      "text": "校园义卖所得将捐给公益项目（记录49）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 50,
      "y": 0,
      "p": 0.1,
      "text": "请按时归还体育器材（记录50）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 51,
      "y": 0,
      "p": 0.11,
      "text": "科技节报名于明天截止（记录51）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 52,
      "y": 0,
      "p": 0.12,
      "text": "请带好水杯参加校园劳动（记录52）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 53,
      "y": 1,
      "p": 0.7,
      "text": "商城文具折扣活动",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 54,
      "y": 0,
      "p": 0.13,
      "text": "午休时请保持走廊安静（记录54）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 55,
      "y": 0,
      "p": 0.14,
      "text": "明天音乐课调整到第二节（记录55）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 56,
      "y": 0,
      "p": 0.02,
      "text": "校报征集校园摄影作品（记录56）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 57,
      "y": 0,
      "p": 0.03,
      "text": "图书馆周三提供免费借阅服务（记录57）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 58,
      "y": 0,
      "p": 0.04,
      "text": "请值日生放学后检查教室门窗（记录58）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 59,
      "y": 0,
      "p": 0.05,
      "text": "本周五社团活动在操场举行（记录59）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 60,
      "y": 0,
      "p": 0.06,
      "text": "校园义卖所得将捐给公益项目（记录60）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 61,
      "y": 0,
      "p": 0.07,
      "text": "请按时归还体育器材（记录61）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 62,
      "y": 0,
      "p": 0.08,
      "text": "科技节报名于明天截止（记录62）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 63,
      "y": 0,
      "p": 0.09,
      "text": "请带好水杯参加校园劳动（记录63）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 64,
      "y": 1,
      "p": 0.65,
      "text": "订购套装享赠品",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 65,
      "y": 0,
      "p": 0.1,
      "text": "午休时请保持走廊安静（记录65）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 66,
      "y": 0,
      "p": 0.11,
      "text": "明天音乐课调整到第二节（记录66）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 67,
      "y": 0,
      "p": 0.12,
      "text": "校报征集校园摄影作品（记录67）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 68,
      "y": 0,
      "p": 0.13,
      "text": "图书馆周三提供免费借阅服务（记录68）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 69,
      "y": 0,
      "p": 0.14,
      "text": "请值日生放学后检查教室门窗（记录69）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 70,
      "y": 0,
      "p": 0.02,
      "text": "本周五社团活动在操场举行（记录70）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 71,
      "y": 0,
      "p": 0.03,
      "text": "校园义卖所得将捐给公益项目（记录71）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 72,
      "y": 1,
      "p": 0.55,
      "text": "新品耳机推广，点击购买",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 73,
      "y": 0,
      "p": 0.04,
      "text": "请按时归还体育器材（记录73）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 74,
      "y": 0,
      "p": 0.05,
      "text": "科技节报名于明天截止（记录74）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 75,
      "y": 0,
      "p": 0.06,
      "text": "请带好水杯参加校园劳动（记录75）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 76,
      "y": 0,
      "p": 0.07,
      "text": "午休时请保持走廊安静（记录76）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 77,
      "y": 0,
      "p": 0.08,
      "text": "明天音乐课调整到第二节（记录77）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 78,
      "y": 0,
      "p": 0.09,
      "text": "校报征集校园摄影作品（记录78）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 79,
      "y": 0,
      "p": 0.1,
      "text": "图书馆周三提供免费借阅服务（记录79）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 80,
      "y": 0,
      "p": 0.11,
      "text": "请值日生放学后检查教室门窗（记录80）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 81,
      "y": 0,
      "p": 0.12,
      "text": "本周五社团活动在操场举行（记录81）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 82,
      "y": 0,
      "p": 0.13,
      "text": "校园义卖所得将捐给公益项目（记录82）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 83,
      "y": 0,
      "p": 0.14,
      "text": "请按时归还体育器材（记录83）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 84,
      "y": 0,
      "p": 0.02,
      "text": "科技节报名于明天截止（记录84）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 85,
      "y": 0,
      "p": 0.03,
      "text": "请带好水杯参加校园劳动（记录85）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 86,
      "y": 1,
      "p": 0.4,
      "text": "周末商场服装促销",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 87,
      "y": 0,
      "p": 0.04,
      "text": "午休时请保持走廊安静（记录87）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 88,
      "y": 0,
      "p": 0.05,
      "text": "明天音乐课调整到第二节（记录88）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 89,
      "y": 0,
      "p": 0.06,
      "text": "校报征集校园摄影作品（记录89）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 90,
      "y": 0,
      "p": 0.07,
      "text": "图书馆周三提供免费借阅服务（记录90）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 91,
      "y": 0,
      "p": 0.08,
      "text": "请值日生放学后检查教室门窗（记录91）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 92,
      "y": 0,
      "p": 0.09,
      "text": "本周五社团活动在操场举行（记录92）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 93,
      "y": 0,
      "p": 0.1,
      "text": "校园义卖所得将捐给公益项目（记录93）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 94,
      "y": 0,
      "p": 0.11,
      "text": "请按时归还体育器材（记录94）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 95,
      "y": 0,
      "p": 0.12,
      "text": "科技节报名于明天截止（记录95）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 96,
      "y": 0,
      "p": 0.13,
      "text": "请带好水杯参加校园劳动（记录96）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 97,
      "y": 1,
      "p": 0.2,
      "text": "付费游戏礼包销售",
      "prediction": 0,
      "group": "fn"
     },
     {
      "id": 98,
      "y": 0,
      "p": 0.14,
      "text": "午休时请保持走廊安静（记录98）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 99,
      "y": 0,
      "p": 0.02,
      "text": "明天音乐课调整到第二节（记录99）",
      "prediction": 0,
      "group": "tn"
     },
     {
      "id": 100,
      "y": 0,
      "p": 0.03,
      "text": "校报征集校园摄影作品（记录100）",
      "prediction": 0,
      "group": "tn"
     }
    ]
   }
  ]
 },
 "reflection": {
  "question": "第1题 · 四格怎样变成指标：以广告为正类，某门槛下TP=6、FN=4、FP=2、TN=88。请算准确率、精确率和召回率，并分别说明分母包含哪些消息。为什么精确率和召回率不能互换？",
  "application": "第2题 · 90%准确率够不够：100条消息中有10条广告、90条通知。方案甲全部放行；方案乙正确拦住8条广告、漏掉2条广告、误拦4条通知，其余通知正常放行。请比较两方案的准确率和召回率。如果目标是减少广告漏拦，你会优先考虑哪个？只看准确率或F1，能否决定真实任务中所有取舍？",
  "reason": "第3题 · 改门槛改了什么：一条真实广告的评分固定为0.55。门槛从0.5改为0.7，它会从混淆矩阵的哪格移到哪格？在整批评分固定时，FP和FN分别可能怎样变化？提高门槛是否保证精确率总会提高？请结合分子、分母或本课数据说明理由。"
 },
 "number": 11,
 "title": "混淆矩阵与分类指标"
}));
