/* =========================================================
 *  真实 X 光判图素材库（取自旧系统「安检工作人员培训考核系统」图像练习 / 仿真训练试卷）
 *  - 每个 case ＝ 一个真实行李包裹；files 里是同一包裹的真实处理版本：
 *      color      标准伪彩
 *      gray       黑白（BW）
 *      enhance    高亮增强
 *      organicoff 有机物剔除（保留高密度 / 金属）
 *  - threat / name / cls 为该包裹的真实判读结论（来自旧系统回查记录，非人工臆测）
 *  - 由 assets/js/xray.js 消费：XRay.cases / XRay.caseOf(seed) / XRay.truth(seed)
 *  - 生成脚本与原始图片来源记录见 README「图像素材」一节
 * ========================================================= */
(function (global) {
  const CASES = [
  { id: 'xrc-01', org: '06798def3b31e667cad2', paper: 'I470268', threat: true, name: "火种", cls: "违禁类 I / 禁止随身和托运 / 火种", files: { color: 'assets/img/xray/xrc-01-color.jpg', gray: 'assets/img/xray/xrc-01-gray.jpg', enhance: 'assets/img/xray/xrc-01-enhance.jpg', organicoff: 'assets/img/xray/xrc-01-organicoff.jpg' } },
  { id: 'xrc-02', org: '0833b9ade0bce9870a9c', paper: 'I470268', threat: true, name: "火种", cls: "违禁类 I / 禁止随身和托运 / 火种", files: { color: 'assets/img/xray/xrc-02-color.jpg', gray: 'assets/img/xray/xrc-02-gray.jpg', enhance: 'assets/img/xray/xrc-02-enhance.jpg', organicoff: 'assets/img/xray/xrc-02-organicoff.jpg' } },
  { id: 'xrc-03', org: '0579c07330237b8f5393', paper: 'I470268', threat: true, name: "火种", cls: "违禁类 I / 禁止随身和托运 / 火种", files: { color: 'assets/img/xray/xrc-03-color.jpg', gray: 'assets/img/xray/xrc-03-gray.jpg', enhance: 'assets/img/xray/xrc-03-enhance.jpg', organicoff: 'assets/img/xray/xrc-03-organicoff.jpg' } },
  { id: 'xrc-04', org: '0616f1a5b92a4dcba540', paper: 'I470268', threat: true, name: "火种", cls: "违禁类 I / 禁止随身和托运 / 火种", files: { color: 'assets/img/xray/xrc-04-color.jpg', gray: 'assets/img/xray/xrc-04-gray.jpg', enhance: 'assets/img/xray/xrc-04-enhance.jpg', organicoff: 'assets/img/xray/xrc-04-organicoff.jpg' } },
  { id: 'xrc-05', org: '067339feb8b3d3f9ddf5', paper: 'I470268', threat: true, name: "火种", cls: "违禁类 I / 禁止随身和托运 / 火种", files: { color: 'assets/img/xray/xrc-05-color.jpg', gray: 'assets/img/xray/xrc-05-gray.jpg', enhance: 'assets/img/xray/xrc-05-enhance.jpg', organicoff: 'assets/img/xray/xrc-05-organicoff.jpg' } },
  { id: 'xrc-06', org: '0997482a26c34122af02', paper: 'I470268', threat: false, name: "", cls: "", files: { color: 'assets/img/xray/xrc-06-color.jpg', gray: 'assets/img/xray/xrc-06-gray.jpg', enhance: 'assets/img/xray/xrc-06-enhance.jpg', organicoff: 'assets/img/xray/xrc-06-organicoff.jpg' } },
  { id: 'xrc-07', org: '0854b8e78acc88dbc4d9', paper: 'I470268', threat: true, name: "火种", cls: "违禁类 I / 禁止随身和托运 / 火种", files: { color: 'assets/img/xray/xrc-07-color.jpg', gray: 'assets/img/xray/xrc-07-gray.jpg', enhance: 'assets/img/xray/xrc-07-enhance.jpg', organicoff: 'assets/img/xray/xrc-07-organicoff.jpg' } },
  { id: 'xrc-08', org: '07104171dc4021658395', paper: 'I470268', threat: true, name: "火种", cls: "违禁类 I / 禁止随身和托运 / 火种", files: { color: 'assets/img/xray/xrc-08-color.jpg', gray: 'assets/img/xray/xrc-08-gray.jpg', enhance: 'assets/img/xray/xrc-08-enhance.jpg', organicoff: 'assets/img/xray/xrc-08-organicoff.jpg' } },
  { id: 'xrc-09', org: '061696582d4de8269519', paper: 'I470268', threat: false, name: "", cls: "", files: { color: 'assets/img/xray/xrc-09-color.jpg', gray: 'assets/img/xray/xrc-09-gray.jpg', enhance: 'assets/img/xray/xrc-09-enhance.jpg', organicoff: 'assets/img/xray/xrc-09-organicoff.jpg' } },
  { id: 'xrc-10', org: '067140928c160b7f8d7a', paper: 'I470268', threat: true, name: "火种", cls: "违禁类 I / 禁止随身和托运 / 火种", files: { color: 'assets/img/xray/xrc-10-color.jpg', gray: 'assets/img/xray/xrc-10-gray.jpg', enhance: 'assets/img/xray/xrc-10-enhance.jpg', organicoff: 'assets/img/xray/xrc-10-organicoff.jpg' } },
  { id: 'xrc-11', org: '00242a78aa6bfdadbcb5', paper: 'I470258', threat: true, name: "火种", cls: "违禁类 I / 禁止随身和托运 / 火种", files: { color: 'assets/img/xray/xrc-11-color.jpg', gray: 'assets/img/xray/xrc-11-gray.jpg', enhance: 'assets/img/xray/xrc-11-enhance.jpg', organicoff: 'assets/img/xray/xrc-11-organicoff.jpg' } },
  { id: 'xrc-12', org: '07774b504e2621fe518f', paper: 'I470258', threat: true, name: "火种", cls: "违禁类 I / 禁止随身和托运 / 火种", files: { color: 'assets/img/xray/xrc-12-color.jpg', gray: 'assets/img/xray/xrc-12-gray.jpg', enhance: 'assets/img/xray/xrc-12-enhance.jpg', organicoff: 'assets/img/xray/xrc-12-organicoff.jpg' } },
  { id: 'xrc-13', org: '0322de48af6d05ef2da2', paper: 'I470258', threat: false, name: "", cls: "", files: { color: 'assets/img/xray/xrc-13-color.jpg', gray: 'assets/img/xray/xrc-13-gray.jpg', enhance: 'assets/img/xray/xrc-13-enhance.jpg', organicoff: 'assets/img/xray/xrc-13-organicoff.jpg' } },
  { id: 'xrc-14', org: '006512e0b06737db176f', paper: 'I470258', threat: false, name: "", cls: "", files: { color: 'assets/img/xray/xrc-14-color.jpg', gray: 'assets/img/xray/xrc-14-gray.jpg', enhance: 'assets/img/xray/xrc-14-enhance.jpg', organicoff: 'assets/img/xray/xrc-14-organicoff.jpg' } },
  { id: 'xrc-15', org: '072681f149b8bed87ea9', paper: 'I470258', threat: false, name: "", cls: "", files: { color: 'assets/img/xray/xrc-15-color.jpg', gray: 'assets/img/xray/xrc-15-gray.jpg', enhance: 'assets/img/xray/xrc-15-enhance.jpg', organicoff: 'assets/img/xray/xrc-15-organicoff.jpg' } },
  { id: 'xrc-16', org: '077001786b85edb0cc66', paper: 'I470258', threat: true, name: "锐器", cls: "违禁类 I / 禁止随身但可托运 / 锐器", files: { color: 'assets/img/xray/xrc-16-color.jpg', gray: 'assets/img/xray/xrc-16-gray.jpg', enhance: 'assets/img/xray/xrc-16-enhance.jpg', organicoff: 'assets/img/xray/xrc-16-organicoff.jpg' } },
  { id: 'xrc-17', org: '08032475db652769e9d4', paper: 'I470258', threat: true, name: "弹药", cls: "违禁类 I / 禁止随身和托运 / 弹药", files: { color: 'assets/img/xray/xrc-17-color.jpg', gray: 'assets/img/xray/xrc-17-gray.jpg', enhance: 'assets/img/xray/xrc-17-enhance.jpg', organicoff: 'assets/img/xray/xrc-17-organicoff.jpg' } },
  { id: 'xrc-18', org: '073804e61782604aa1ab', paper: 'I470258', threat: true, name: "锐器", cls: "违禁类 I / 禁止随身但可托运 / 锐器", files: { color: 'assets/img/xray/xrc-18-color.jpg', gray: 'assets/img/xray/xrc-18-gray.jpg', enhance: 'assets/img/xray/xrc-18-enhance.jpg', organicoff: 'assets/img/xray/xrc-18-organicoff.jpg' } },
  { id: 'xrc-19', org: '059584113d4cc97078ac', paper: 'I470258', threat: false, name: "", cls: "", files: { color: 'assets/img/xray/xrc-19-color.jpg', gray: 'assets/img/xray/xrc-19-gray.jpg', enhance: 'assets/img/xray/xrc-19-enhance.jpg', organicoff: 'assets/img/xray/xrc-19-organicoff.jpg' } },
  { id: 'xrc-20', org: '0664b42ff4f9b6f4dba3', paper: 'I470258', threat: false, name: "", cls: "", files: { color: 'assets/img/xray/xrc-20-color.jpg', gray: 'assets/img/xray/xrc-20-gray.jpg', enhance: 'assets/img/xray/xrc-20-enhance.jpg', organicoff: 'assets/img/xray/xrc-20-organicoff.jpg' } }
  ];
  global.XRayCases = CASES;
  if (global.XRay) global.XRay.cases = CASES;
})(window);
