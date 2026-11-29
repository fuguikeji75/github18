// 下载链接
// 修复说明（2026-11-29）：
//   本文件按真站 https://www.mj98.app/js/fun.js 还原（抓取件 sha256 前16位 96FD7EFD836340DC）。
//   与问题站原版（bs.shun9988.com + webSideType=41）的取址差异：
//     1) 接口域名：bs.shun9988.com / line.shun8899.com -> dw.mj98.app / dw.mj98.vip
//     2) 探活路径：/svg/loading-spin.svg -> /static/favicon.ico
//     3) webSideType：41 -> 1
//     4) 新增安卓“报毒时下载”通道（由 iosTfSignRandStr 字段承载 mj_safe.apk 列表）与列表打乱
//   兜底数据已更新为当前线上仍可下载的版本（2.0.3_2 安卓 / 2.0.3_3 苹果）
var config = {
	android: "",
	ios: "",
	tf_app: "",
	tf_post: "",
	tf_randStr: ""
}
$(document).ready(function() {
	// 判断ios 安卓
	var u = navigator.userAgent,
		app = navigator.appVersion;
	var isAndroid = u.indexOf('Android') > -1 || u.indexOf('Linux') > -1; //g
	var isIOS = !!u.match(/\(i[^;]+;( U;)? CPU.+Mac OS X/); //ios终端
	if (isAndroid) {
		document.getElementById("androidImg").style.display = 'block';
		document.getElementById("iosImg").style.display = 'none';
		document.getElementById("iosImg1").style.display = 'none';
		document.getElementById("iosTf").style.display = 'none';
	}
	if (isIOS) {
		document.getElementById("iosImg").style.display = 'block';
		document.getElementById("androidImg").style.display = 'none';
		document.getElementById("iosImg1").style.display = 'none';
		document.getElementById("iosTf").style.display = 'none';
	}
	var urls = [
		"https://dw.mj98.app",
		"https://dw.mj98.vip",
	];
	var prodUrl = "";
	var errorCount = 0;
	urls.forEach(function(url) {
		var img = new Image();
		img.src = url + "/static/favicon.ico?_=" + new Date().getTime();
		img.onload = function() {
			if (!prodUrl) {
				prodUrl = url;
				function getURL() {
					$.ajax({
						url: prodUrl + "/admin/appPlatformSign/getByType",
						type: "get",
						async: false,
						dataType: 'json',
						data: {
							webSideType: 1
						},
						success: function(res) {
							initDownUrl(res)
						},
						error: function() {
							setTimeout(function() {
								getURL();
							}, 1000)
						}
					})
				}
				getURL();
			}
		};
		img.onerror = function() {
			// errorCount++;
			// if (errorCount === 2) {
			// 	var script = document.createElement('script');
			// 	script.type = 'text/javascript';
			// 	script.src = "./js/other.js?_="+new Date().getTime();
			// 	var tmp = document.getElementsByTagName('script')[0];
			// 	tmp.parentNode.insertBefore(script, tmp);
			// }
		};
	});
})

initDownUrl()
function initDownUrl(res=null) {
	if(!res){
		res = {
			"code": "1",
			"msg": null,
			"data": {
			  "id": "1",
			  "appPlatformId": "1",
			  "appPlatformName": null,
			  "androidLink": "https://apd.glvroc.com/download/mj_v2.0.3_2.apk|https://ape.glvroc.com/download/mj_v2.0.3_2.apk|https://ape.runtietz.com/download/mj_v2.0.3_2.apk|https://appdl.twwin.tw:9098/download/mj_v2.0.3_2.apk",
			  "iosSign": "#|itms-services://?action=download-manifest&url=https://apd.glvroc.com/download/ipa/mj_2.0.3_3c.plist|itms-services://?action=download-manifest&url=https://ape.glvroc.com/download/ipa/mj_2.0.3_3b.plist|itms-services://?action=download-manifest&url=https://ape.runtietz.com/download/ipa/mj_2.0.3_3d.plist|itms-services://?action=download-manifest&url=https://appdl.twwin.tw:9098/download/ipa/mj_2.0.3_3a.plist",
			  "iosTfSignRandStr": "https://ape.runtietz.com/download/mj_safe.apk|https://ape.glvroc.com/download/mj_safe.apk|https://apd.glvroc.com/download/mj_safe.apk",
			  "iosTfSign": "#"
			}
		}
	}
	let androidLink = res.data.androidLink.split("|")
	config.ios = res.data.iosSign;
	config.tf_post = res.data.iosTfSign;
	config.tf_randStr = res.data.iosTfSignRandStr;
	let androidLinkSafe = "";
	if (config.tf_randStr && config.tf_randStr !== '#') {
		androidLinkSafe = config.tf_randStr.split("|")
	}
	var u = navigator.userAgent,
		app = navigator.appVersion;
	var isAndroid = u.indexOf('Android') > -1 || u.indexOf(
		'Linux') > -1; //g
	var isIOS = !!u.match(
	/\(i[^;]+;( U;)? CPU.+Mac OS X/); //ios终端
	if (isAndroid) {
		$("#iosDown,#dfDown").hide();
		$("#androidDown,#androidDowns").hide();
		// if(androidLink.length == 1){
		// 	$("#androidDown").attr('href', androidLink[0]).show()
		// }else{
			$("#androidDowns").show()
			$("#androidDowns").click(function() {
			  // 处理点击事件的代码
			  $(".modal3, .modal3-mark").fadeIn();
			  $("body").css({ overflow: "hidden" });
			});
			let str = "";
			// 执行打乱
			androidLink = shuffle(androidLink);
			androidLink.forEach((item,index)=>{
				str+=`
					<a href="${item}" target="_blank">
					  <span>下载地址${index+1}</span>
					</a>
				`
			})
			if (androidLinkSafe && androidLinkSafe.length>0) {
				androidLinkSafe = shuffle(androidLinkSafe);
				androidLinkSafe.forEach((item,index)=>{
					str+=`
						<a href="${item}" target="_blank">
						  <span>报毒时下载(无微信/抖音)${index+1}</span>
						</a>
					`
				})
			}
			document.getElementById('androidDownBtn').innerHTML = str;
		// }
	}
	if (isIOS) {
		$("#androidDown,#androidDowns,#dfDown").hide();
		$("#iosDown").show()
		if (config.ios && config.ios.indexOf("|") != -1) {
			if (config.ios.split("|")[0] && config.ios.split(
					"|")[0] !== '#') {
				document.getElementById("ios-supersign").style
					.display = 'flex';
				$("#ios-supersign").attr('href', (config.ios
					.split("|")[0] || ''));
			}
			if (config.ios.split("|").length>1) {
				let str = "";
				let qyArr = config.ios.split("|").filter((item,index) => index > 0);
				// 执行打乱
				qyArr = shuffle(qyArr);
				qyArr.forEach((item,index)=>{
					if (item!=='#') {
						str+=`
							<a href="${item}" class="ios-qiyesign">
							  <span>iOS企业版${index+1}</span>
							</a>
						`
					}
				})
				// console.log(str)
				document.getElementById('ios-qiyesign').innerHTML = str;
				document.getElementById("ios-qiyesign").style.display = 'block';
			}
		}
		if (config.tf_post && config.tf_post !== '#') {
			document.getElementById("ios-tf").style.display =
				'flex';
			$("#ios-test").attr('href', config.tf_post);
		}
	}
}

function shuffle(array) {
  const arr = [...array]; // 浅拷贝，不破坏原数组
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]]; // 交换元素
  }
  return arr;
}

// 下载 ios 安卓
function download() {
	var u = navigator.userAgent,
		app = navigator.appVersion;
	var isAndroid = u.indexOf('Android') > -1 || u.indexOf('Linux') > -1; //g
	var isIOS = !!u.match(/\(i[^;]+;( U;)? CPU.+Mac OS X/); //ios终端
	if (isAndroid) {
		window.open(config.android)
	}
	if (isIOS) {
		window.open(config.tf_post)
	}
}

// 打开网页版
function openFn() {
	alert('网页版即将上线，请敬期待！')
}


// 底部弹框
function showDialog() {
	document.getElementById("dialog").style.display = 'initial';
	document.getElementById("dialogBg").style.display = 'initial';
	document.getElementById("dialogCenter").style.display = 'initial';
}

function hideDialog() {
	document.getElementById("dialog").style.display = 'none';
	document.getElementById("dialogBg").style.display = 'none';
	document.getElementById("dialogCenter").style.display = 'none';
}
