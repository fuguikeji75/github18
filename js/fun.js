// 下载链接（修复版 v3 · 带远程开关 · 2026-12-31 对齐真站 mj688.app / 2.0.5_1）
// ---------------------------------------------------------------------------
// 取址顺序：
//   1) 先访问控制页 https://bv02.cc/wzchaxun.html ，读取其中
//      <script type="application/json" id="wz-config"> { ... } </script> 的内容
//      - enabled = 开（true）            -> 只查询真站下载地址（dw.mj688.app，webSideType=1）
//      - enabled = 关（false）           -> 使用控制页里配置的自定义下载地址
//      - 控制页 404 / 超时 / JSON 解析失败 -> 同“开”，查真站
//   2) 真站接口连不上或返回空 -> 用本文件内置兜底数据（当前线上可下的 2.0.5_1）
//
// 变更记录：
//   2026-12-31 真站由 mj98.app 迁到 mj688.app，接口域名 dw.mj98.app/dw.mj98.vip -> dw.mj688.app；
//              下载数据 2.0.3_2 / 2.0.3_3 -> 2.0.5_1（CDN 由 glvroc.com 换为 olkpa.com，另两个没变）。
//   2026-11-29 首次修复：接口从 bs.shun9988.com(41) 改为真站 dw.*(1)，并加远程开关。
// 调试/换域名：可在页面里先设置 window.WZ_CONFIG_URL 覆盖控制页地址
// ---------------------------------------------------------------------------
var WZ_CONFIG_URL = window.WZ_CONFIG_URL || "https://bv02.cc/wzchaxun.html";
var REAL_HOSTS = ["https://dw.mj688.app"];
var REAL_SIDE_TYPE = 1;

// 内置兜底（真站当前线上版本，2026-12-31 实测全部 200）
var FALLBACK_DATA = {
	"androidLink": "https://apd.olkpa.com/download/mj_v2.0.5_1.apk|https://ape.olkpa.com/download/mj_v2.0.5_1.apk|https://ape.runtietz.com/download/mj_v2.0.5_1.apk|https://appdl.twwin.tw:9098/download/mj_v2.0.5_1.apk",
	"iosSign": "#|itms-services://?action=download-manifest&url=https://apd.olkpa.com/download/ipa/mj_2.0.5_1c.plist|itms-services://?action=download-manifest&url=https://ape.olkpa.com/download/ipa/mj_2.0.5_1b.plist|itms-services://?action=download-manifest&url=https://ape.runtietz.com/download/ipa/mj_2.0.5_1d.plist|itms-services://?action=download-manifest&url=https://appdl.twwin.tw:9098/download/ipa/mj_2.0.5_1a.plist",
	"iosTfSignRandStr": "https://ape.runtietz.com/download/mj_safe.apk|https://ape.olkpa.com/download/mj_safe.apk|https://apd.olkpa.com/download/mj_safe.apk",
	"iosTfSign": "#"
}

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

	// 先用兜底数据把界面渲染出来，避免等接口时按钮空白
	initDownUrl();

	// 再读远程开关
	readWzConfig(function(conf) {
		if (conf && isCustomMode(conf)) {
			var data = buildCustomData(conf);
			if (data) {
				initDownUrl({
					code: "1",
					msg: null,
					data: data
				});
				return;
			}
		}
		// 开关开启 / 找不到控制页 / 自定义地址为空 -> 查真站
		queryRealSite();
	});
})

/* ======================= 远程开关 ======================= */
function readWzConfig(cb) {
	var done = false;

	function finish(v) {
		if (done) return;
		done = true;
		cb(v);
	}
	// 4 秒兜底：拿不到就按“开着”处理
	var timer = setTimeout(function() {
		finish(null);
	}, 4000);
	$.ajax({
		url: WZ_CONFIG_URL + (WZ_CONFIG_URL.indexOf("?") > -1 ? "&" : "?") + "_=" + new Date().getTime(),
		type: "get",
		dataType: "text",
		cache: false,
		timeout: 4000,
		success: function(txt) {
			clearTimeout(timer);
			finish(parseWzConfig(txt));
		},
		error: function() {
			clearTimeout(timer);
			finish(null);
		}
	});
}

function parseWzConfig(txt) {
	try {
		if (!txt) return null;
		var m = /<script[^>]*id\s*=\s*["']wz-config["'][^>]*>([\s\S]*?)<\/script>/i.exec(txt);
		if (!m) return null;
		var raw = String(m[1]).replace(/^\s+|\s+$/g, "");
		if (!raw) return null;
		var obj = JSON.parse(raw);
		if (!obj || typeof obj !== "object") return null;
		return obj;
	} catch (e) {
		return null;
	}
}

// 返回 true 表示“开关关闭 -> 用自定义地址”；其余一律按开启处理
function isCustomMode(conf) {
	if (!conf) return false;
	var en = (conf.enabled !== undefined) ? conf.enabled : conf.switch;
	if (typeof en === "boolean") return en === false;
	if (typeof en === "number") return en === 0;
	if (typeof en === "string") {
		var s = en.replace(/^\s+|\s+$/g, "").toLowerCase();
		return (s === "false" || s === "0" || s === "off" || s === "close" ||
			s === "closed" || s === "关" || s === "关闭");
	}
	if (conf.mode !== undefined) {
		return String(conf.mode).toLowerCase() === "custom";
	}
	return false;
}

function toArr(v) {
	if (!v) return [];
	if (Object.prototype.toString.call(v) === "[object Array]") {
		return v.map(function(s) {
			return String(s).replace(/^\s+|\s+$/g, "");
		}).filter(function(s) {
			return !!s && s !== "#";
		});
	}
	if (typeof v === "string") {
		return v.split(/[\r\n|]+/).map(function(s) {
			return s.replace(/^\s+|\s+$/g, "");
		}).filter(function(s) {
			return !!s && s !== "#";
		});
	}
	return [];
}

// 允许直接写 plist 地址，自动补成 itms-services
function normalizeIos(list) {
	return list.map(function(x) {
		if (/^itms-services:/i.test(x)) return x;
		if (/^https?:\/\//i.test(x)) {
			return "itms-services://?action=download-manifest&url=" + x;
		}
		return x;
	});
}

// 自定义配置 -> initDownUrl 认识的数据结构；某一类没填就沿用内置兜底
function buildCustomData(conf) {
	var and = toArr(conf.android !== undefined ? conf.android : conf.androidLink);
	var ios = normalizeIos(toArr(conf.ios !== undefined ? conf.ios : conf.iosSign));
	var safe = toArr(conf.safe !== undefined ? conf.safe : (conf.androidSafe !== undefined ? conf.androidSafe : conf.iosTfSignRandStr));
	var tf = (conf.tf !== undefined ? conf.tf : conf.iosTfSign);
	tf = (tf === undefined || tf === null || tf === "") ? "#" : String(tf).replace(/^\s+|\s+$/g, "");

	if (!and.length && !ios.length) return null;

	return {
		androidLink: and.length ? and.join("|") : FALLBACK_DATA.androidLink,
		iosSign: "#" + (ios.length ? "|" + ios.join("|") : "|" + FALLBACK_DATA.iosSign.split("|").slice(1).join("|")),
		iosTfSignRandStr: safe.length ? safe.join("|") : FALLBACK_DATA.iosTfSignRandStr,
		iosTfSign: tf || "#"
	};
}

/* ======================= 真站取址 ======================= */
function queryRealSite() {
	var hostIdx = 0,
		tries = 0;

	function nextHost() {
		if (hostIdx >= REAL_HOSTS.length) {
			// 全部不通 -> 保持内置兜底数据
			return;
		}
		var base = REAL_HOSTS[hostIdx];
		var img = new Image();
		img.onload = function() {
			request(base);
		};
		img.onerror = function() {
			hostIdx++;
			tries = 0;
			nextHost();
		};
		img.src = base + "/static/favicon.ico?_=" + new Date().getTime();
	}

	function request(base) {
		$.ajax({
			url: base + "/admin/appPlatformSign/getByType",
			type: "get",
			dataType: "json",
			timeout: 6000,
			data: {
				webSideType: REAL_SIDE_TYPE
			},
			success: function(res) {
				if (res && res.data && (res.data.iosSign || res.data.androidLink)) {
					initDownUrl(res);
				} else {
					again(base);
				}
			},
			error: function() {
				again(base);
			}
		});
	}

	function again(base) {
		if (tries++ < 2) {
			setTimeout(function() {
				request(base);
			}, 1000);
		} else {
			hostIdx++;
			tries = 0;
			nextHost();
		}
	}
	nextHost();
}

/* ======================= 渲染 ======================= */
function initDownUrl(res) {
	if (!res || !res.data) {
		res = {
			code: "1",
			msg: null,
			data: FALLBACK_DATA
		};
	}

	let androidLink = String(res.data.androidLink || "#").split("|")
	config.ios = res.data.iosSign || "#";
	config.tf_post = res.data.iosTfSign || "#";
	config.tf_randStr = res.data.iosTfSignRandStr || "#";
	let androidLinkSafe = "";
	if (config.tf_randStr && config.tf_randStr !== '#') {
		androidLinkSafe = String(config.tf_randStr).split("|")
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
		$("#androidDowns").off('click').on('click', function() {
			$(".modal3, .modal3-mark").fadeIn();
			$("body").css({
				overflow: "hidden"
			});
		});
		$("#androidDowns").show();
		let str = "";
		// 执行打乱
		androidLink = shuffle(androidLink);
		androidLink.forEach((item, index) => {
			str += `
					<a href="${item}" target="_blank">
					  <span>下载地址${index+1}</span>
					</a>
				`
		})
		if (androidLinkSafe && androidLinkSafe.length > 0) {
			androidLinkSafe = shuffle(androidLinkSafe);
			androidLinkSafe.forEach((item, index) => {
				str += `
						<a href="${item}" target="_blank">
						  <span>报毒时下载(无微信/抖音)${index+1}</span>
						</a>
					`
			})
		}
		document.getElementById('androidDownBtn').innerHTML = str;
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
			if (config.ios.split("|").length > 1) {
				let str = "";
				let qyArr = config.ios.split("|").filter((item, index) => index > 0);
				// 执行打乱
				qyArr = shuffle(qyArr);
				qyArr.forEach((item, index) => {
					if (item !== '#') {
						str += `
							<a href="${item}" class="ios-qiyesign">
							  <span>iOS企业版${index+1}</span>
							</a>
						`
					}
				})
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
