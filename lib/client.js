window.__ModuleLoader__.load({
	id: "@cold777/dsh-takeover",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		"use strict";
		var __defProp = Object.defineProperty;
		var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
		var __getOwnPropNames = Object.getOwnPropertyNames;
		var __hasOwnProp = Object.prototype.hasOwnProperty;
		var __export = (target, all) => {
		  for (var name in all)
		    __defProp(target, name, { get: all[name], enumerable: true });
		};
		var __copyProps = (to, from, except, desc) => {
		  if (from && typeof from === "object" || typeof from === "function") {
		    for (let key of __getOwnPropNames(from))
		      if (!__hasOwnProp.call(to, key) && key !== except)
		        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
		  }
		  return to;
		};
		var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
		
		// src/client.ts
		var client_exports = {};
		__export(client_exports, {
		  AnchorBlock: () => AnchorBlock,
		  CommandsGrid: () => CommandsGrid,
		  ComposerChip: () => ComposerChip,
		  DoctorBlock: () => DoctorBlock,
		  ForeignBrowser: () => ForeignBrowser,
		  HELP_SVG: () => HELP_SVG,
		  HandoffPreview: () => HandoffPreview,
		  HelpCard: () => HelpCard,
		  InboxHistory: () => InboxHistory,
		  MEMORY_SVG: () => MEMORY_SVG,
		  MemoryCard: () => MemoryCard,
		  NOTICE_TTL_MS: () => NOTICE_TTL_MS,
		  Panel: () => Panel,
		  PanelBoundary: () => PanelBoundary,
		  PendingList: () => PendingList,
		  PickupGuide: () => PickupGuide,
		  ProviderMatrix: () => ProviderMatrix,
		  RelayJumpBar: () => RelayJumpBar,
		  RelayLedgerBlock: () => RelayLedgerBlock,
		  SendCard: () => SendCard,
		  TargetChips: () => TargetChips,
		  TeamDeviceBlock: () => TeamDeviceBlock,
		  WorkspaceBody: () => WorkspaceBody,
		  apply: () => apply,
		  buildReportHtml: () => buildReportHtml,
		  codedError: () => codedError,
		  contextHealthOf: () => contextHealthOf,
		  coverageTextOf: () => coverageTextOf,
		  cursorStep: () => cursorStep,
		  envelopeCharsOf: () => envelopeCharsOf,
		  errorMessage: () => errorMessage,
		  failBannerText: () => failBannerText,
		  failCodeOf: () => failCodeOf,
		  filterCommands: () => filterCommands,
		  gChordView: () => gChordView,
		  inject: () => inject,
		  paletteMove: () => paletteMove,
		  rejectionCount: () => rejectionCount,
		  rejectionTitle: () => rejectionTitle,
		  reportWords: () => reportWords,
		  ringArcPct: () => ringArcPct,
		  ringToneOf: () => ringToneOf
		});
		module.exports = __toCommonJS(client_exports);
		var import_react = require("react");
		
		// src/providers.ts
		var PROVIDERS = [
		  // claude / codex / cursor：simple-icons（CC0，官方 path 收录）
		  {
		    name: "claude",
		    adapter: "claude-code",
		    label: "Claude Code",
		    outboundEligible: true,
		    icon: {
		      kind: "mark",
		      mark: { viewBox: "0 0 24 24", tile: "#D97757", paths: [{ d: "m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z", fill: "#fff" }] }
		    },
		    resume: {
		      id: "resume-claude",
		      product: "Claude Code",
		      description: "\u628A\u4E00\u6761 Claude Code \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u53EF\u9644\u4F1A\u8BDD id\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u5168\u91CF\u8BFB\u53D6\u672C\u5730\u8BB0\u5F55\uFF08\u542B\u88AB\u66FF\u6362/\u653E\u5F03\u5206\u652F\u7684\u6761\u76EE\uFF0Cthinking \u5757\u4EE5 [thinking] \u6807\u8BB0\u4FDD\u7559\uFF09\uFF1B\u4E0D\u590D\u6D3B CLI\u3001\u4E0D\u56DE\u653E\u5DE5\u5177\u8C03\u7528\u3002"
		    }
		  },
		  {
		    name: "codex",
		    adapter: "codex",
		    label: "Codex CLI",
		    outboundEligible: true,
		    icon: {
		      kind: "mark",
		      mark: { viewBox: "0 0 24 24", tile: "#0f0f0f", paths: [{ d: "M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z", fill: "#fff" }] }
		    },
		    resume: {
		      id: "resume-codex",
		      product: "Codex",
		      description: "\u628A\u4E00\u6761 Codex \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u53EF\u9644\u4F1A\u8BDD id\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u6392\u9664 Codex \u7684 system / developer / reasoning / world-state / \u8DE8 agent \u8BB0\u5F55\u3002"
		    }
		  },
		  {
		    name: "opencode",
		    adapter: "opencode",
		    label: "OpenCode",
		    outboundEligible: true,
		    icon: {
		      kind: "mark",
		      mark: {
		        // opencode：opencode.ai 官方 favicon（环形 #fff，双色原样保留）
		        viewBox: "0 0 512 512",
		        tile: "#131010",
		        paths: [
		          // 白色方环即 opencode favicon 的全部可见形态（曾误塞一条 d="#5A5858" 的颜色串当「芯」，
		          // 浏览器对非法 path data 静默忽略——删掉让代码与渲染一致）
		          { d: "M384 416H128V96H384V416ZM320 160H192V352H320V160Z", fill: "#fff" }
		        ]
		      }
		    },
		    resume: {
		      id: "resume-opencode",
		      product: "OpenCode",
		      description: "\u628A\u4E00\u6761 OpenCode \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u53EF\u9644\u4F1A\u8BDD id \u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB OpenCode \u672C\u5730\u5B58\u50A8\u7684\u4F1A\u8BDD\u8BB0\u5F55\uFF1B\u4E0D\u590D\u6D3B\u8FDB\u7A0B\u3001\u4E0D\u56DE\u653E\u5B58\u50A8\u7684\u8C03\u7528\u3002"
		    }
		  },
		  {
		    name: "zcode",
		    adapter: "zcode",
		    label: "ZCode",
		    outboundEligible: true,
		    icon: {
		      kind: "mark",
		      mark: {
		        // zcode：docs.z.ai 官方 favicon 的 Z 标志（白色三块，#2D2D2D 底）
		        viewBox: "0 0 30 30",
		        tile: "#2D2D2D",
		        paths: [
		          { d: "M15.47,7.1l-1.3,1.85c-0.2,0.29-0.54,0.47-0.9,0.47h-7.1V7.09C6.16,7.1,15.47,7.1,15.47,7.1z", fill: "#fff" },
		          { d: "M24.3 7.1L13.14 22.91L5.7 22.91L16.86 7.1Z", fill: "#fff" },
		          { d: "M14.53,22.91l1.31-1.86c0.2-0.29,0.54-0.47,0.9-0.47h7.09v2.33H14.53z", fill: "#fff" }
		        ]
		      }
		    },
		    resume: {
		      id: "resume-zcode",
		      product: "ZCode",
		      description: "\u628A\u4E00\u6761 ZCode \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u53EF\u9644\u4F1A\u8BDD id\uFF08\u652F\u6301\u77ED\u524D\u7F00\uFF09\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB ZCode \u7684 sqlite \u5E93\uFF08readonly\u3001\u968F\u5F00\u968F\u5173\uFF0C\u9700 Node \u226522\uFF09\uFF1B\u4E0D\u56DE\u653E\u8C03\u7528\u3001\u4E0D\u590D\u6D3B CLI\uFF1B\u538B\u7F29\u6BB5\u53EA\u662F\u6458\u8981\u6807\u8BB0\uFF0C\u4ECD\u5728\u5E93\u91CC\u7684\u65E7\u884C\u4FDD\u7559\u3002"
		    }
		  },
		  {
		    name: "pi",
		    adapter: "pi",
		    label: "Pi",
		    outboundEligible: true,
		    icon: {
		      kind: "mark",
		      mark: {
		        // pi：earendil-works/pi 仓库 pi-logo.ts 的官方像素定义（珊瑚/蓝/黄，1:1 复刻）
		        viewBox: "0 0 800 800",
		        tile: "#27272a",
		        paths: [
		          { d: "M165.29 165.29H517.36V400H400V282.65H165.29Z", fill: "#F09082" },
		          { d: "M165.29 282.65H282.65V400H400V517.36H282.65V634.72H165.29Z", fill: "#4D9ABF" },
		          { d: "M517.36 400H634.72V634.72H517.36Z", fill: "#F1BE58" }
		        ]
		      }
		    },
		    resume: {
		      id: "resume-pi",
		      product: "Pi",
		      description: "\u628A\u4E00\u6761 Pi \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u53EF\u9644\u4F1A\u8BDD id\u3001JSONL \u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u6CBF Pi \u5F53\u524D\u6D3B\u8DC3\u53F6\u5B50\u8BFB\u53D6\uFF0C\u6392\u9664 thinking\u3001hooks\u3001system \u6D88\u606F\u4E0E\u6269\u5C55\u6CE8\u5165\u7684\u8BB0\u5F55\u3002"
		    }
		  },
		  {
		    name: "workbuddy",
		    adapter: "workbuddy",
		    label: "WorkBuddy",
		    outboundEligible: true,
		    icon: {
		      // workbuddy：workbuddy.cn 官方 logo.svg 整体内嵌（自带渐变圆底，不走 tile）
		      kind: "full",
		      svg: '<svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">\n<g clip-path="url(#clip0_542_3370)">\n<rect width="40" height="40" rx="20" fill="url(#paint0_linear_542_3370)"/>\n<g filter="url(#filter0_f_542_3370)">\n<circle cx="31.3411" cy="43.6183" r="12.8704" fill="#FFE355" fill-opacity="0.49" style="fill:#FFE355;fill:color(display-p3 1.0000 0.8891 0.3348);fill-opacity:0.49;"/>\n</g>\n<path d="M28.5931 3.12762C28.9853 2.77585 29.0091 2.76226 29.2968 2.74499C29.7628 2.71096 30.1894 2.93488 30.916 3.59634C32.6132 5.13875 34.9769 8.30904 36.4462 11.0168L37.0138 12.0682L37.8156 12.4668C38.5896 12.8579 39.8593 13.6593 40.3898 14.0895C40.6297 14.2878 40.6638 14.2925 40.9133 14.1954C42.0388 13.7572 43.6506 14.3382 45.0727 15.7024C46.3529 16.9294 47.5794 19.026 48.0491 20.7757C48.1177 21.0574 48.2087 21.6628 48.2419 22.1134C48.349 23.6964 47.8414 24.9608 46.8637 25.5331C46.664 25.6484 46.6505 25.6795 46.6561 26.1774C46.7011 28.5481 46.0621 30.9144 44.7785 33.2221C43.3293 35.8133 40.7489 38.4945 37.2566 41.0199C35.3813 42.3846 30.9445 44.9701 28.9382 45.8778C24.1324 48.0414 20.2794 48.8709 16.9329 48.4609C14.9368 48.219 12.6769 47.44 11.34 46.5355C10.9885 46.2925 10.9325 46.2774 10.6637 46.3543C9.2327 46.7651 7.35867 45.9207 5.76659 44.1535C5.13165 43.4471 4.1065 41.7127 3.77404 40.7843C3.0054 38.6118 3.15852 36.6506 4.18236 35.4799C4.44671 35.1785 4.45511 35.1658 4.39735 34.6589C4.30195 33.8289 4.25837 32.6008 4.30192 31.808L4.33666 31.0674L3.22502 29.101C1.5033 26.0375 0.409325 23.4645 -0.012563 21.4992C-0.235219 20.4218 -0.221193 19.9436 0.0522186 19.5899C0.21871 19.3763 0.764928 19.1545 1.42322 19.0329C3.08041 18.742 6.69466 19.0056 10.7155 19.7155L11.1329 19.788L12.0511 18.976C13.5747 17.6264 14.587 16.8696 16.4531 15.706C18.3981 14.4891 20.5929 13.4877 23.0648 12.695L23.8577 12.4414L24.2939 11.2964C25.8547 7.17615 27.4533 4.13844 28.5931 3.12762ZM15.5182 24.243C13.7542 25.2615 12.8718 25.7706 12.2236 26.3413C9.59893 28.6526 8.61811 32.3134 9.73545 35.6274C10.0114 36.4457 10.5201 37.3283 11.5386 39.0923C12.5571 40.8564 13.0671 41.7383 13.6378 42.3864C15.9491 45.0112 19.6103 45.9929 22.9243 44.8755C23.7426 44.5995 24.6249 44.0899 26.3888 43.0714L36.5375 37.2121C38.3016 36.1936 39.184 35.6845 39.8321 35.1137C42.4568 32.8024 43.4373 29.1409 42.3198 25.8269C42.0438 25.0086 41.5342 24.1264 40.5158 22.3624C39.4973 20.5983 38.9882 19.7159 38.4175 19.0678C36.1062 16.4432 32.4454 15.4622 29.1314 16.5796C28.3131 16.8556 27.431 17.3651 25.6669 18.3836L15.5182 24.243Z" fill="url(#paint1_linear_542_3370)"/>\n<rect x="16.4961" y="31.3344" width="4.00904" height="8.32646" rx="2.00452" transform="rotate(-30 16.4961 31.3344)" fill="white" style="fill:white;fill-opacity:1;"/>\n<rect x="27.3125" y="25.0894" width="4.00904" height="8.32646" rx="2.00452" transform="rotate(-30 27.3125 25.0894)" fill="white" style="fill:white;fill-opacity:1;"/>\n</g>\n<defs>\n<filter id="filter0_f_542_3370" x="7.47033" y="19.7475" width="47.742" height="47.7416" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">\n<feFlood flood-opacity="0" result="BackgroundImageFix"/>\n<feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/>\n<feGaussianBlur stdDeviation="5.50019" result="effect1_foregroundBlur_542_3370"/>\n</filter>\n<linearGradient id="paint0_linear_542_3370" x1="20" y1="0" x2="20" y2="40" gradientUnits="userSpaceOnUse">\n<stop stop-color="#0EC8A9" style="stop-color:#0EC8A9;stop-color:color(display-p3 0.0565 0.7837 0.6625);stop-opacity:1;"/>\n<stop offset="1" stop-color="#01C886" style="stop-color:#01C886;stop-color:color(display-p3 0.0021 0.7858 0.5246);stop-opacity:1;"/>\n</linearGradient>\n<linearGradient id="paint1_linear_542_3370" x1="14.6642" y1="11.0783" x2="33.3762" y2="43.4885" gradientUnits="userSpaceOnUse">\n<stop stop-color="white" stop-opacity="0.8" style="stop-color:white;stop-opacity:0.8;"/>\n<stop offset="0.437689" stop-color="white" style="stop-color:white;stop-opacity:1;"/>\n</linearGradient>\n<clipPath id="clip0_542_3370">\n<rect width="40" height="40" rx="20" fill="white" style="fill:white;fill-opacity:1;"/>\n</clipPath>\n</defs>\n</svg>'
		    },
		    resume: {
		      id: "resume-workbuddy",
		      product: "WorkBuddy",
		      description: "\u628A\u4E00\u6761 WorkBuddy \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u53EF\u9644\u4F1A\u8BDD id\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u5BFC\u5165\u53D7\u652F\u6301\u7684 WorkBuddy transcript / \u5B58\u50A8\u8BB0\u5F55\uFF0C\u6C38\u4E0D\u56DE\u653E\u5B58\u50A8\u7684\u8C03\u7528\u3002"
		    }
		  },
		  {
		    name: "cursor",
		    adapter: "cursor",
		    label: "Cursor",
		    outboundEligible: true,
		    icon: {
		      kind: "mark",
		      mark: { viewBox: "0 0 24 24", tile: "#1a1a1a", paths: [{ d: "M11.503.131 1.891 5.678a.84.84 0 0 0-.42.726v11.188c0 .3.162.575.42.724l9.609 5.55a1 1 0 0 0 .998 0l9.61-5.55a.84.84 0 0 0 .42-.724V6.404a.84.84 0 0 0-.42-.726L12.497.131a1.01 1.01 0 0 0-.996 0M2.657 6.338h18.55c.263 0 .43.287.297.515L12.23 22.918c-.062.107-.229.064-.229-.06V12.335a.59.59 0 0 0-.295-.51l-9.11-5.257c-.109-.063-.064-.23.061-.23", fill: "#fff" }] }
		    },
		    resume: {
		      id: "resume-cursor",
		      product: "Cursor",
		      description: "\u628A\u4E00\u6761 Cursor \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u53EF\u9644\u4F1A\u8BDD id\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u5BFC\u5165\u53D7\u652F\u6301\u7684 Cursor transcript / store \u8BB0\u5F55\uFF0C\u6C38\u4E0D\u56DE\u653E\u5B58\u50A8\u7684\u8C03\u7528\u3002"
		    }
		  },
		  {
		    name: "grok",
		    adapter: "grok",
		    label: "Grok CLI",
		    outboundEligible: true,
		    icon: {
		      kind: "mark",
		      mark: {
		        // grok：xAI 官方 logomark（gilbarbara/logos 收录的官方矢量，256×246 单 path）
		        viewBox: "0 0 256 246",
		        tile: "#111111",
		        paths: [{ d: "M63.8307299,56.8426545 C91.2989169,29.362978 131.465298,21.9776085 165.542128,34.9726459 L167.855892,35.8902557 C175.501463,38.7335174 182.164746,42.7796414 187.363427,46.5414469 L158.506099,59.882758 C131.637157,48.5973415 100.857492,56.2740175 82.0711204,75.0832754 C56.6656274,100.496833 51.5320736,144.566967 81.3069473,173.04336 L-1.42108547e-14,245.764227 C4.29613789,239.840925 9.45698399,234.190695 14.7493257,228.586421 L20.5645541,222.456072 L23.1726477,219.681571 C38.703877,203.027306 51.983468,185.912092 43.6693415,162.973056 L42.9033683,160.992465 C28.3109637,125.495663 36.8086459,83.896995 63.8307299,56.8426545 Z M220.785826,35.2560304 L256,0 L245.871984,14.068605 C224.778304,43.78544 215.415895,62.4930162 224.761831,102.727911 L224.69655,102.66263 C231.927394,133.390838 224.194269,167.466048 199.225391,192.464878 C167.746834,224.002573 117.372848,231.022982 75.8893821,202.634909 L104.811992,189.227703 C131.287711,199.638122 160.254097,195.066907 181.071863,174.224565 C201.890397,153.381454 206.565294,123.024196 196.101882,97.7634735 C194.113496,92.9733751 188.149873,91.7706665 183.977257,94.8542395 L98.8698734,157.755289 L220.785826,35.1466653 L220.785826,35.2560304 Z", fill: "#fff" }]
		      }
		    },
		    resume: {
		      id: "resume-grok",
		      product: "Grok",
		      description: "\u628A\u4E00\u6761 Grok \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u53EF\u9644\u4F1A\u8BDD id\u3001\u4F1A\u8BDD\u76EE\u5F55\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u7528 Grok \u53EF\u89C1\u7684 updates.jsonl \u6D41\uFF0C\u6C38\u4E0D\u8BFB chat_history.jsonl \u539F\u59CB\u6A21\u578B\u4E0A\u4E0B\u6587\u3002"
		    }
		  },
		  {
		    name: "gemini",
		    adapter: "gemini",
		    label: "Gemini CLI",
		    // 双轴独立：gemini 是读取器（进 FOREIGN_PROVIDERS），但交接目标轴不收——
		    // 「把会话交接给 Gemini CLI」与「读取 Gemini CLI 的会话」是两个方向。
		    outboundEligible: false,
		    // 暂无官方矢量在册：图标走 ProviderIcon 中性兜底——未经核实的「官方 path」不入表
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-gemini",
		      product: "Gemini CLI",
		      description: "\u628A\u4E00\u6761 Gemini CLI \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u672C\u5730\u8BB0\u5F55\u662F\u65B0\u65E7\u53CC\u683C\u5F0F JSONL/JSON\uFF0C\u5B50\u4EE3\u7406\u4F1A\u8BDD\u5355\u72EC\u5B58\u76D8\uFF0C\u53EF\u9644\u4F1A\u8BDD id\uFF08\u8BB0\u5F55\u8DEF\u5F84\uFF09\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB Gemini CLI \u672C\u5730 chats/ \u4E0B\u7684\u4F1A\u8BDD\u6587\u4EF6\uFF08JSONL \u65B0\u683C\u5F0F / \u6574\u5757 JSON \u65E7\u683C\u5F0F\uFF0C\u542B\u5B50\u4EE3\u7406\u4F1A\u8BDD\u76EE\u5F55\uFF09\uFF1Binfo/error/warning CLI \u63D0\u793A\u4E0E\u659C\u6760\u547D\u4EE4\u884C\u4E0D\u8FDB\u5BF9\u8BDD\u6D41\uFF1B\u53EA\u8BFB\u4E0D\u5199\u3001\u4E0D\u590D\u6D3B Gemini CLI \u8FDB\u7A0B\u3002"
		    }
		  },
		  {
		    // 0.25 jsonl 族扩容（kimi / codebuddy / qoder / kiro）：与 gemini 同款双轴纪律——
		    // 只进读取器轴，不进交接目标轴（outboundEligible: false）；暂无核实过的官方
		    // 矢量，icon 显式 'none' 走中性兜底——未经核实的「官方 path」不入表。
		    name: "kimi",
		    adapter: "kimi",
		    label: "Kimi Code",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-kimi",
		      product: "Kimi Code",
		      description: "\u628A\u4E00\u6761 Kimi Code \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u8BB0\u5F55\u662F wd_<\u76EE\u5F55>/<\u4F1A\u8BDD>/agents/main/wire.jsonl \u4E8B\u4EF6\u6D41\uFF0C\u53EF\u9644\u4F1A\u8BDD\u76EE\u5F55\u540D\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB\u5404\u4F1A\u8BDD agents/main/wire.jsonl \u53EF\u89C1\u4E8B\u4EF6\u6D41\uFF08turn.prompt / \u6587\u672C\u4E0E think \u5185\u5BB9\u5757 / \u5DE5\u5177\u8C03\u7528\u4E0E\u7ED3\u679C\uFF09\uFF0Cthink \u5757\u4EE5 [thinking] \u6807\u8BB0\u4FDD\u7559\uFF1B\u4F34\u751F state.json / session_index.jsonl \u53EA\u53D6\u6807\u9898\u4E0E\u5DE5\u4F5C\u76EE\u5F55\uFF1B\u53EA\u8BFB\u4E0D\u5199\u3001\u4E0D\u590D\u6D3B Kimi CLI \u8FDB\u7A0B\u3002"
		    }
		  },
		  {
		    name: "codebuddy",
		    adapter: "codebuddy",
		    label: "CodeBuddy",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-codebuddy",
		      product: "CodeBuddy",
		      description: "\u628A\u4E00\u6761 CodeBuddy \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u4E3B\u4F1A\u8BDD\u662F\u4E00\u6587\u4EF6\u4E00\u4F1A\u7684 JSONL\uFF0C\u53EF\u9644\u4F1A\u8BDD id\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB projects \u4E0B cwd \u8F6C\u4E49\u76EE\u5F55\u4E00\u5C42\u7684\u4E3B\u4F1A\u8BDD JSONL\uFF08WorkBuddy \u5185\u6838\u8BB0\u5F55\u65CF\uFF09\uFF1B\u5B50\u4EE3\u7406 transcript \u4E0D\u5728\u672C\u671F\u8303\u56F4\uFF1B\u53EA\u8BFB\u4E0D\u5199\u3001\u4E0D\u56DE\u653E\u5B58\u50A8\u7684\u8C03\u7528\u3002"
		    }
		  },
		  {
		    name: "qoder",
		    adapter: "qoder",
		    label: "Qoder",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-qoder",
		      product: "Qoder",
		      description: "\u628A\u4E00\u6761 Qoder \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u4E3B\u4F1A\u8BDD\u662F\u4E00\u6587\u4EF6\u4E00\u4F1A\u7684 JSONL\uFF08\u4E0E Claude Code \u540C\u65CF\u8BB0\u5F55\uFF09\uFF0C\u53EF\u9644\u4F1A\u8BDD id\uFF08\u8BB0\u5F55\u8DEF\u5F84\uFF09\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB projects \u4E0B\u9879\u76EE\u76EE\u5F55\u4E00\u5C42\u7684\u4E3B\u4F1A\u8BDD JSONL\uFF0Ccwd \u53D6\u81EA\u8BB0\u5F55\u672C\u8EAB\uFF08\u76EE\u5F55\u540D\u53CD\u89E3\u6709\u6B67\u4E49\uFF0C\u4E0D\u731C\uFF09\uFF1B\u5B50\u4EE3\u7406 transcript \u4E0D\u8BFB\uFF1B\u53EA\u8BFB\u4E0D\u5199\u3001\u4E0D\u590D\u6D3B Qoder\u3002"
		    }
		  },
		  {
		    name: "kiro",
		    adapter: "kiro",
		    label: "Kiro",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-kiro",
		      product: "Kiro",
		      description: "\u628A\u4E00\u6761 Kiro \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1BCLI \u4F1A\u8BDD\u662F <uuid>.jsonl \u4E8B\u4EF6\u6D41\uFF08\u53E6\u6709 .json/.history \u4F34\u751F\u4F46\u4E0D\u8BFB\uFF09\uFF0C\u53EF\u9644\u4F1A\u8BDD id\u3001JSONL \u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB sessions/cli \u4E0B\u7684 <uuid>.jsonl \u4E8B\u4EF6\u6D41\uFF08Prompt / AssistantMessage / ToolResults\uFF09\uFF1B\u4F34\u751F .json \u4E0E .history \u4E0D\u8BFB\uFF1B\u4E8B\u4EF6\u6D41\u6CA1\u6709 cwd \u5B57\u6BB5\u65F6\u5982\u5B9E\u7559\u7A7A\uFF1B\u53EA\u8BFB\u4E0D\u5199\u3001\u4E0D\u590D\u6D3B Kiro\u3002"
		    }
		  },
		  {
		    // 0.25 sqlite/文件族扩容（copilot / devin / mimo / aider / cline / continue）：
		    // 与 jsonl 族同款双轴纪律——只进读取器轴，不进交接目标轴（outboundEligible: false）；
		    // 暂无核实过的官方矢量，icon 显式 'none' 走中性兜底——未经核实的「官方 path」不入表。
		    name: "copilot",
		    adapter: "copilot",
		    label: "Copilot CLI",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-copilot",
		      product: "GitHub Copilot CLI",
		      description: "\u628A\u4E00\u6761 GitHub Copilot CLI \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u8BB0\u5F55\u662F ~/.copilot/session-store.db \u660E\u6587 SQLite\uFF08sessions/turns \u8868\uFF09\uFF0C\u53EF\u9644\u4F1A\u8BDD id \u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB session-store.db\uFF08node:sqlite readonly\u3001\u968F\u5F00\u968F\u5173\uFF0C\u9700 Node \u226522\uFF09\uFF1B\u5217\u540D\u63A2\u6D4B\u4E0D\u4E2D\u65F6\u5982\u5B9E\u62A5\u964D\u7EA7\uFF0C\u4E0D\u7C89\u9970\u6210\u7A7A\u4F1A\u8BDD\uFF1B\u4E0D\u56DE\u653E\u8C03\u7528\u3001\u4E0D\u590D\u6D3B Copilot CLI\u3002"
		    }
		  },
		  {
		    name: "devin",
		    adapter: "devin",
		    label: "Devin CLI",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-devin",
		      product: "Devin CLI",
		      description: "\u628A\u4E00\u6761 Devin CLI \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u8BB0\u5F55\u662F XDG \u6570\u636E\u6839\u4E0B cli/sessions.db\uFF08sessions \u8868\u5E26 main_chain_id \u8840\u7F18\u5B57\u6BB5\uFF09\uFF0C\u53EF\u9644\u4F1A\u8BDD id \u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB sessions.db\uFF08node:sqlite readonly\u3001\u968F\u5F00\u968F\u5173\uFF0C\u9700 Node \u226522\uFF09\uFF1B\u94FE\u5F0F\u4F1A\u8BDD\u6309 sessions \u8868\u9010\u6761\u5C55\u793A\u3001\u94FE\u9996\u5C3E\u4E0D\u5408\u5E76\uFF1B\u9010\u8F6E\u8BB0\u5F55\u8868\u63A2\u6D4B\u4E0D\u4E2D\u65F6\u6B63\u6587\u89E3\u6790\u4E3A\u7A7A\u5E76\u5982\u5B9E\u6D6E\u51FA note\u3002"
		    }
		  },
		  {
		    name: "mimo",
		    adapter: "mimo",
		    label: "MiMo Code",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-mimo",
		      product: "MiMo Code",
		      description: "\u628A\u4E00\u6761 MiMo Code\uFF08\u5C0F\u7C73\uFF09\u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u8BB0\u5F55\u662F ~/.local/share \u5E94\u7528\u6570\u636E\u76EE\u5F55\u7684 SQLite\uFF08session \u8868\uFF09\uFF0C\u76EE\u5F55\u540D\u672A\u5B8C\u5168\u6838\u5B9E\u3001\u5019\u9009\u76EE\u5F55\u9010\u4E2A\u626B\u63CF\uFF0C\u53EF\u9644\u4F1A\u8BDD id \u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB\u5019\u9009\u76EE\u5F55\u626B\u63CF\u547D\u4E2D\u7684\u660E\u6587\u5E93\uFF08node:sqlite readonly\u3001\u968F\u5F00\u968F\u5173\uFF0C\u9700 Node \u226522\uFF09\uFF1B\u76EE\u5F55\u540D\u672A\u5B8C\u5168\u6838\u5B9E\u2014\u2014\u5168\u4E0D\u547D\u4E2D\u65F6 supported=false \u5E76\u8BDA\u5B9E\u6807\u6CE8\uFF08\u4E0D\u76F2\u731C\u56FA\u5B9A\u8DEF\u5F84\uFF09\uFF0C\u786E\u8BA4\u540E\u53EF\u7528 HANDOFF_ROOT_MIMO \u6307\u5B9A\u5E93\u6587\u4EF6\uFF1B\u4E0D\u56DE\u653E\u8C03\u7528\u3001\u4E0D\u590D\u6D3B MiMo Code\u3002"
		    }
		  },
		  {
		    name: "aider",
		    adapter: "aider",
		    label: "Aider",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-aider",
		      product: "Aider",
		      description: "\u628A\u4E00\u6761 Aider \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u65E0\u4F1A\u8BDD\u5E93\u2014\u2014\u5386\u53F2\u5728\u5404 git \u9879\u76EE\u6839\u7684 .aider.chat.history.md / .aider.input.history\uFF0C\u4ECE\u8D77\u70B9\u5411\u4E0A\u63A2\u6D4B\u9879\u76EE\u6839\uFF0C\u53EF\u9644\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB\u9879\u76EE\u6839\u7684\u5386\u53F2\u6587\u4EF6\uFF1Amarkdown \u5BF9\u8BDD\u5386\u53F2\u4E3A\u534A\u7ED3\u6784\u5316\u65E5\u5FD7\uFF0C`> ` \u884C\u8BB0\u7528\u6237\u8F6E\u3001\u5176\u4F59\u6B63\u6587\u8BB0 assistant \u8F6E\uFF0C\u89E3\u6790\u5C3D\u529B\u800C\u4E3A\uFF08\u5DE5\u5177\u8F93\u51FA/\u622A\u65AD\u6BB5\u53EF\u80FD\u6DF7\u5165\uFF09\u5E76\u4EE5 note \u6807\u6CE8\uFF1B\u53EA\u8BFB\u4E0D\u5199\u3001\u4E0D\u590D\u6D3B Aider\u3002"
		    }
		  },
		  {
		    name: "cline",
		    adapter: "cline",
		    label: "Cline",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-cline",
		      product: "Cline",
		      description: "\u628A\u4E00\u6761 Cline\uFF08VS Code \u6269\u5C55\uFF09\u4EFB\u52A1\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u8BB0\u5F55\u662F globalStorage/tasks/<taskId>/api_conversation_history.json\uFF08Anthropic \u98CE\u683C\u6D88\u606F\u6570\u7EC4\uFF09\uFF0C\u53EF\u9644\u4EFB\u52A1 id\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB\u5404 VS Code \u53D8\u4F53 globalStorage\uFF08saoudrizwan.claude-dev / cline.cline\uFF09\u4E0B\u7684 api_conversation_history.json\uFF1Bui_messages.json\uFF08say/ask UI \u4E8B\u4EF6\u6D41\uFF09\u4E0D\u8BFB\uFF1Bapi \u5386\u53F2\u6CA1\u6709 cwd \u5B57\u6BB5\u65F6\u5982\u5B9E\u7559\u7A7A\uFF1B\u53EA\u8BFB\u4E0D\u5199\u3001\u4E0D\u590D\u6D3B Cline\u3002"
		    }
		  },
		  {
		    name: "continue",
		    adapter: "continue",
		    label: "Continue",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-continue",
		      product: "Continue",
		      description: "\u628A\u4E00\u6761 Continue\uFF08IDE \u6269\u5C55\uFF09\u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u8BB0\u5F55\u662F ~/.continue/sessions/ \u7684 sessions.json \u7D22\u5F15 + <sessionId>.json \u4F1A\u8BDD\u6587\u4EF6\uFF0C\u53EF\u9644\u4F1A\u8BDD id\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB sessions \u76EE\u5F55\u4E0B\u7684\u7D22\u5F15\u4E0E\u4F1A\u8BDD\u6587\u4EF6\uFF08history \u6D88\u606F\u6D41\u53D6 user/assistant \u6587\u672C\uFF0Csystem/tool \u89D2\u8272\u8DF3\u8FC7\uFF09\uFF1B\u7D22\u5F15\u7F3A\u5E2D\u65F6\u9000\u5316\u4E3A\u76EE\u5F55\u626B\u63CF\uFF1B\u6CA1\u6709 cwd \u5B57\u6BB5\u65F6\u53EA\u5728 workspace \u8DEF\u5F84\u5728\u573A\u65F6\u5C3D\u529B\u63D0\u53D6\uFF0C\u5426\u5219\u7559\u7A7A\uFF1B\u53EA\u8BFB\u4E0D\u5199\u3001\u4E0D\u590D\u6D3B Continue\u3002"
		    }
		  },
		  {
		    // 适配器收尾四家（qwen / antigravity / openclaw / goose）：与前两批同款双轴纪律——
		    // 只进读取器轴，不进交接目标轴（outboundEligible: false）；暂无核实过的官方矢量，
		    // icon 显式 'none' 走中性兜底——未经核实的「官方 path」不入表，不出冒牌标。
		    name: "qwen",
		    adapter: "qwen",
		    label: "Qwen Code",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-qwen",
		      product: "Qwen Code",
		      description: "\u628A\u4E00\u6761 Qwen Code\uFF08\u963F\u91CC\uFF09\u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u672C\u5730\u8BB0\u5F55\u65B0\u65E7\u53CC\u5E03\u5C40\uFF08tmp/ \u7684 Gemini \u65CF JSON/JSONL\u3001projects/ \u7684 ChatRecord JSONL\uFF0C\u90FD\u63A2\u6D4B\uFF09\uFF0C\u53EF\u9644\u4F1A\u8BDD id\uFF08\u8BB0\u5F55\u8DEF\u5F84\uFF09\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB ~/.qwen \u53CC\u5E03\u5C40\u4E0B\u7684\u4F1A\u8BDD\u8BB0\u5F55\uFF08tmp/ \u8D70 Gemini \u65CF\u5F52\u4E00\uFF0Cprojects/ \u6309 ChatRecord \u5F52\u4E00\uFF1Aagent_mention \u7B49\u63A7\u5236 subtype \u4E0E\u4EE3\u63D0\u4EA4\u4E0D\u8FDB\u6D41\uFF0Cthought \u5757\u4EE5 [thinking] \u6807\u8BB0\u4FDD\u7559\uFF0Ccwd \u53D6\u81EA\u8BB0\u5F55\u672C\u8EAB\uFF09\uFF1BQWEN.md \u8BB0\u5FC6\u4F53\u7CFB\u4E0D\u5728\u4F1A\u8BDD\u8F74\u3001\u4E0D\u8BFB\uFF1B\u53EA\u8BFB\u4E0D\u5199\u3001\u4E0D\u590D\u6D3B Qwen Code \u8FDB\u7A0B\u3002"
		    }
		  },
		  {
		    name: "antigravity",
		    adapter: "antigravity",
		    label: "Antigravity",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-antigravity",
		      product: "Antigravity",
		      description: "\u628A\u4E00\u6761 Antigravity\uFF08Google\uFF09\u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u6B63\u6587\u662F brain \u76EE\u5F55\u7684 transcript.jsonl\uFF08antigravity-cli \u4E0E antigravity \u4E24\u4E2A brain \u5E03\u5C40\u90FD\u63A2\u6D4B\uFF09\uFF0Cconversation_summaries.db \u53EA\u4F5C\u5DE5\u4F5C\u76EE\u5F55\u7D22\u5F15\uFF0C\u53EF\u9644\u4F1A\u8BDD id\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB brain \u76EE\u5F55\u7684 transcript JSONL\uFF08USER_EXPLICIT \u8F93\u5165\u5265 <USER_REQUEST> \u58F3\u3001MODEL \u56DE\u590D\u3001tool_calls \u6458\u8981\u8F6E\uFF0Cthinking \u4EE5 [thinking] \u6807\u8BB0\u4FDD\u7559\uFF09\uFF1B\u8DE8\u7AEF\u7D22\u5F15\u5E93\u53EA\u53D6 workspace \u6620\u5C04\uFF0C\u7F3A\u5E2D/\u63A2\u6D4B\u4E0D\u4E2D\u65F6 cwd \u5982\u5B9E\u7559\u7A7A\uFF1B\u53EA\u8BFB\u4E0D\u5199\u3001\u4E0D\u590D\u6D3B Antigravity\u3002"
		    }
		  },
		  {
		    name: "openclaw",
		    adapter: "openclaw",
		    label: "OpenClaw",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-openclaw",
		      product: "OpenClaw",
		      description: "\u628A\u4E00\u6761 OpenClaw \u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u65B0\u7248\u662F\u5404 agent \u7684 openclaw-agent.sqlite\uFF08session_nodes + transcript_events\uFF09\uFF0C\u65E7\u7248\u662F sessions/ \u7684 JSONL \u4E0E sessions.json \u7D22\u5F15\uFF0C\u4E24\u5F62\u6001\u90FD\u63A2\u6D4B\uFF0C\u53EF\u9644\u4F1A\u8BDD id\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB\u5404 agent \u7684\u4F1A\u8BDD\u5E93\uFF08node:sqlite readonly\u3001\u968F\u5F00\u968F\u5173\uFF0C\u9700 Node \u226522\uFF09\u4E0E\u65E7\u7248 transcript JSONL\uFF0C\u53EA\u53D6 user/assistant \u6587\u672C\uFF1B\u538B\u7F29\uFF08zstd\uFF09\u4E8B\u4EF6\u884C\u5728\u7F3A zstd \u652F\u6301\u7684 Node \u4E0A\u8DF3\u8FC7\u3001\u89E3\u6790\u4E3A\u7A7A\u65F6\u5982\u5B9E\u6309\u4E0D\u53EF\u7528\u6807\u6CE8\uFF1B\u4E0D\u56DE\u653E\u8C03\u7528\u3001\u4E0D\u590D\u6D3B OpenClaw\u3002"
		    }
		  },
		  {
		    name: "goose",
		    adapter: "goose",
		    label: "Goose",
		    outboundEligible: false,
		    icon: { kind: "none" },
		    resume: {
		      id: "resume-goose",
		      product: "Goose",
		      description: "\u628A\u4E00\u6761 Goose\uFF08Block\uFF09\u4F1A\u8BDD\u62C9\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF0C\u751F\u6210\u516D\u6BB5\u4EA4\u63A5\u5361\u63A5\u624B\u5DE5\u4F5C\uFF1B\u6570\u636E\u76EE\u5F55\u6309\u5019\u9009\u63A2\u6D4B\uFF08\u4E0A\u6E38\u5E94\u7528\u7B56\u7565\u63A8\u5BFC\u7684\u5E38\u89C1\u8DEF\u5F84\uFF0CHANDOFF_ROOT_GOOSE \u53EF\u76F4\u6307\uFF09\uFF0C\u65B0\u7248 sessions.db / \u65E7\u7248 JSONL \u90FD\u63A2\u6D4B\uFF0C\u53EF\u9644\u4F1A\u8BDD id\u3001\u8BB0\u5F55\u8DEF\u5F84\u6216\u6807\u9898\u5173\u952E\u8BCD\u3002",
		      recoveryBoundary: "\u8BFB\u53D6\u5668\u53EA\u8BFB\u63A2\u6D4B\u547D\u4E2D\u7684 sessions/ \u5B58\u50A8\uFF08sessions.db \u8D70 node:sqlite readonly\u3001\u968F\u5F00\u968F\u5173\uFF0C\u9700 Node \u226522\uFF1BJSONL \u53EA\u53D6 text \u5757\uFF09\uFF1B\u5019\u9009\u5168\u4E0D\u547D\u4E2D\u65F6 supported=false \u5E76\u8BDA\u5B9E\u6807\u6CE8\u300C\u8DEF\u5F84\u6309\u4E0A\u6E38\u6E90\u7801\u63A8\u5BFC\u3001\u672A\u5728\u5B9E\u673A\u6838\u5B9E\uFF0C\u5F85\u793E\u533A\u786E\u8BA4\u300D\u2014\u2014\u7EDD\u4E0D\u81C6\u9020\u56FA\u5B9A\u8DEF\u5F84\uFF1B\u4E0D\u56DE\u653E\u8C03\u7528\u3001\u4E0D\u590D\u6D3B Goose\u3002"
		    }
		  }
		];
		var RESUME_PROVIDERS = PROVIDERS.map((p) => p.name);
		
		// src/brand-icons.ts
		var DSH_MARK = { viewBox: "0 0 23.16 17.04", tile: "#4D6BFE", paths: [{ d: "M22.9168 1.43018C22.6713 1.31018 22.5658 1.53918 22.4223 1.65519C22.3733 1.69269 22.3318 1.74169 22.2903 1.78669C21.9317 2.1697 21.5127 2.42121 20.9657 2.39121C20.1657 2.34621 19.4827 2.59771 18.8787 3.20973C18.7502 2.45521 18.3236 2.0047 17.6746 1.71569C17.3351 1.56568 16.9916 1.41518 16.7536 1.08867C16.5876 0.856163 16.5421 0.597155 16.4591 0.341647C16.4061 0.187643 16.3536 0.0301382 16.1761 0.00363739C15.9836 -0.0263635 15.9081 0.135141 15.8326 0.270145C15.5306 0.822162 15.4136 1.43018 15.4251 2.0462C15.4516 3.43174 16.0366 4.53527 17.1991 5.3203C17.3311 5.4103 17.3651 5.5003 17.3236 5.63181C17.2441 5.90231 17.1501 6.16482 17.0671 6.43533C17.0141 6.60784 16.9351 6.64584 16.7501 6.57033C16.1121 6.30383 15.5611 5.90931 15.074 5.4328C14.2475 4.63328 13.5 3.75075 12.568 3.05973C12.349 2.89822 12.13 2.74822 11.9034 2.60522C10.9524 1.68169 12.028 0.923165 12.277 0.833162C12.5375 0.739159 12.3675 0.41615 11.5259 0.42015C10.6844 0.42365 9.91439 0.705658 8.93286 1.08117C8.78935 1.13767 8.63835 1.17867 8.48384 1.21267C7.59332 1.04367 6.66829 1.00617 5.70226 1.11517C3.88321 1.31768 2.43016 2.1777 1.36213 3.64575C0.0790928 5.4103 -0.222916 7.41536 0.146595 9.50642C0.535106 11.7105 1.66014 13.535 3.38869 14.9616C5.18125 16.4406 7.24581 17.1657 9.60138 17.0266C11.0319 16.9441 12.6245 16.7526 14.421 15.2321C14.874 15.4576 15.3496 15.5476 16.1381 15.6151C16.7456 15.6716 17.3306 15.5851 17.7836 15.4911C18.4931 15.3411 18.4441 14.6841 18.1876 14.5636C16.1081 13.595 16.5646 13.9891 16.1496 13.67C17.2061 12.42 18.8202 10.1979 19.3182 7.17235C19.3672 6.83834 19.4297 6.36783 19.4222 6.09732C19.4182 5.93231 19.4562 5.86831 19.6447 5.84931C20.1657 5.78931 20.6712 5.64681 21.1357 5.3913C22.4833 4.65528 23.0268 3.44624 23.1548 1.9972C23.1738 1.77569 23.1508 1.54668 22.9168 1.43018ZM11.1749 14.4736C9.15936 12.889 8.18184 12.3675 7.77832 12.39C7.40081 12.4125 7.46881 12.8445 7.55182 13.126C7.63882 13.404 7.75182 13.5955 7.91033 13.8396C8.01983 14.0011 8.09533 14.2411 7.80083 14.4216C7.15181 14.8231 6.02327 14.2866 5.97027 14.2601C4.65673 13.4865 3.5587 12.4655 2.78467 11.069C2.03715 9.72493 1.60314 8.28289 1.53164 6.74384C1.51264 6.37233 1.62214 6.24082 1.99215 6.17332C2.47916 6.08332 2.98118 6.06432 3.46769 6.13582C5.52476 6.43633 7.27581 7.35586 8.74385 8.8129C9.58188 9.64243 10.2159 10.634 10.8689 11.6025C11.5634 12.631 12.3105 13.611 13.262 14.4146C13.598 14.6961 13.866 14.9101 14.1225 15.0681C13.349 15.1546 12.058 15.1731 11.1749 14.4746L11.1749 14.4736ZM12.141 8.25988C12.141 8.09488 12.273 7.96338 12.439 7.96338C12.4765 7.96338 12.5105 7.97088 12.541 7.98188C12.5825 7.99688 12.6205 8.01938 12.6505 8.05338C12.7035 8.10588 12.7335 8.18088 12.7335 8.25988C12.7335 8.42489 12.6015 8.55639 12.4355 8.55639C12.2695 8.55639 12.141 8.42489 12.141 8.25988ZM15.1415 9.79893C14.949 9.87793 14.7565 9.94544 14.5715 9.95294C14.2845 9.96794 13.9715 9.85143 13.8015 9.70893C13.5375 9.48742 13.3485 9.36342 13.2695 8.97691C13.2355 8.8119 13.2545 8.55639 13.2845 8.40989C13.3525 8.09438 13.277 7.89187 13.0545 7.70787C12.8735 7.55786 12.643 7.51636 12.39 7.51636C12.2955 7.51636 12.209 7.47486 12.1445 7.44136C12.039 7.38886 11.9519 7.25735 12.035 7.09585C12.0615 7.04335 12.19 6.91584 12.22 6.89334C12.5635 6.69784 12.9595 6.76184 13.326 6.90834C13.6655 7.04735 13.9225 7.30236 14.292 7.66287C14.6695 8.09838 14.7375 8.21838 14.9525 8.54539C15.1225 8.8009 15.277 9.06341 15.3831 9.36392C15.4471 9.55142 15.3641 9.70493 15.1415 9.79893Z", fill: "#fff" }] };
		var BRAND_MARKS = {
		  ...Object.fromEntries(
		    PROVIDERS.flatMap((p) => p.icon.kind === "mark" ? [[p.name, p.icon.mark]] : [])
		  ),
		  dsh: DSH_MARK
		};
		var BRAND_FULL_SVG = Object.fromEntries(
		  PROVIDERS.flatMap((p) => p.icon.kind === "full" ? [[p.name, p.icon.svg]] : [])
		);
		var PROVIDER_LABEL = {
		  ...Object.fromEntries(PROVIDERS.map((p) => [p.name, p.label])),
		  dsh: "DeepSeek Harness"
		};
		
		// src/locales.ts
		var NS = "dsh-takeover";
		var zh = {
		  appTitle: "dsh-takeover \u4F1A\u8BDD\u63A5\u7BA1",
		  appSubtitle: "\u547D\u4EE4\u901F\u89C8 \xB7 \u8BFB\u53D6\u5668\u5F00\u5173 \xB7 \u5DE5\u4F5C\u53F0\u5728\u4F1A\u8BDD\u8F93\u5165\u6846\u5185\u300C\u63A5\u529B\u300D\u6309\u94AE",
		  refresh: "\u27F3 \u5237\u65B0",
		  cmdTitle: "\u547D\u4EE4\u901F\u89C8",
		  cmdBadge: "\u4F1A\u8BDD\u91CC\u7528\uFF0C\u5361\u7247\u53EA\u8BFB",
		  cmdHandoffDesc: "\u5BC4\u5B58\u5F53\u524D\u4F1A\u8BDD \u2192 \u6536\u4EF6\u7BB1",
		  cmdInboxDesc: "\u5F00\u5C40\u53D6\u4EF6\uFF08\u6D88\u8D39\u5373\u5F03\uFF09",
		  cmdResumeDesc: "\u62C9\u53D6 {name} \u4F1A\u8BDD",
		  cmdOffTitle: "{label} \u5DF2\u5728\u652F\u6301\u77E9\u9635\u505C\u7528\uFF0C\u547D\u4EE4\u4F1A\u8FD4\u56DE\u300C\u5DF2\u505C\u7528\u300D",
		  inboxTitle: "\u6536\u4EF6\u7BB1\u6982\u89C8",
		  badgePending: "\u5F85\u53D6\u4EF6 {n}",
		  badgeArchived: "\u5DF2\u5B58\u6863 {n}",
		  pendingDupChip: "\u91CD\u590D {n}",
		  rejectionsBadge: "\u62D2\u6536 {n}",
		  rejectionsTitle: "\u5199=\u5BC4\u5B58\u95F8\u62D2\u6536 \u8BFB=\u8BFB\u4FA7\u574F\u5361 \u53D6=\u53D6\u4EF6\u6838\u9A8C\u5F02\u5E38",
		  pendingDupTitle: "\u540C id \u91CD\u590D\u6587\u4EF6\u5DF2\u6309\u9996\u89C1\u53BB\u91CD\u2014\u2014\u591A\u65B9\u53EF\u5199\u6536\u4EF6\u7BB1\u7684\u9632\u5FA1\u8BA1\u6570",
		  pendingDirHint: "\u5BF9\u5E94\u76EE\u5F55 ~/.handoff/pending/",
		  archivedDirHint: "\u5DF2\u6D88\u8D39\u5361\u7684\u5B58\u6863\u76EE\u5F55 ~/.handoff/archived/\uFF08\u6EDA\u52A8\u4FDD\u7559\u6700\u8FD1 50 \u5F20\uFF0C\u66F4\u65E9\u7684\u81EA\u52A8\u6E05\u7406\uFF09",
		  clearArchived: "\u6E05\u7A7A\u5DF2\u6D88\u8D39",
		  clearConfirm: "\u786E\u8BA4\u6E05\u7A7A {n} \u5F20\uFF1F\u4E0D\u53EF\u6062\u590D",
		  clearArchivedTitle: "\u5220\u9664 archived/ \u76EE\u5F55\u4E0B\u5168\u90E8\u5DF2\u6D88\u8D39\u5361\u7247\uFF08\u4E0D\u53EF\u6062\u590D\uFF09",
		  clearedNotice: "\u5DF2\u6E05\u7A7A\uFF1A{n} \u5F20\u5DF2\u6D88\u8D39\u5361\u7684 .md \u5DF2\u4ECE archived/ \u5220\u9664\uFF08\u4E0D\u53EF\u6062\u590D\uFF09",
		  dismissBtn: "\u5FFD\u7565",
		  dismissingBtn: "\u5FFD\u7565\u4E2D\u2026",
		  dismissTitle: "\u8FD9\u5F20\u5361\u4E0D\u63A5\u4E86\uFF1A\u539F\u6837\u79FB\u5165 archived/ \u5B58\u6863\uFF08\u4E0D\u6D88\u8D39\u3001\u53EF\u8FFD\u6EAF\uFF09",
		  dismissedNotice: "\u5DF2\u5FFD\u7565 {id}\u2014\u2014\u5361\u4E0E\u4FE1\u5C01\u539F\u6837\u79FB\u5165 archived/",
		  emptyInbox: "\u6536\u4EF6\u7BB1\u4E3A\u7A7A\u2014\u2014\u8FD8\u6CA1\u6709\u5F85\u53D6\u4EF6\u7684\u4EA4\u63A5\u5361\u3002\u5BC4\u5B58\u540E\u5361\u7247\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\uFF0C\u70B9\u5361\u7247\u4E0A\u7684\u300C\u4E00\u952E\u53D6\u4EF6\u300D\u5373\u53EF\u5F00\u5DE5\uFF1B\u4E5F\u53EF\u4EE5\u5728\u4F1A\u8BDD\u91CC\u8F93\u5165 /inbox \u53D6\u4EF6\u3002",
		  from: "\u6765\u6E90 {name}",
		  project: "\u9879\u76EE {name}",
		  idLabel: "\u7F16\u53F7 {id}",
		  previewEmpty: "\uFF08\u5361\u7247\u6B63\u6587\u4E3A\u7A7A\uFF09",
		  previewHint: "\u2014\u2014 \u9884\u89C8\u622A\u81EA\u5361\u7247\u6B63\u6587\uFF08\u76EE\u6807\u6BB5\u7A7A\u65F6\u56DE\u9000\u53D6\u300C\u505A\u5230\u54EA\u300D\u6BB5\uFF09\uFF1B\u5B8C\u6574\u5185\u5BB9\u8BF7\u5728\u4F1A\u8BDD\u91CC\u8F93\u5165 /inbox \u67E5\u770B\u3002",
		  filterPlaceholder: "\u8FC7\u6EE4\uFF1A\u6807\u9898 / \u6765\u6E90 / \u7F16\u53F7\u2026",
		  filterAria: "\u6536\u4EF6\u7BB1\u5373\u65F6\u8FC7\u6EE4\uFF08\u5339\u914D\u6807\u9898\u3001\u6765\u6E90\u540D\u6216\u7F16\u53F7\uFF0C\u6E05\u7A7A\u5373\u6062\u590D\u5168\u90E8\uFF09",
		  filterShortcut: "\u5FEB\u6377\u952E\uFF1A/ \u805A\u7126\u8FC7\u6EE4\uFF1BCtrl/\u2318+K \u547D\u4EE4\u9762\u677F\uFF1B\u6709\u5B57\u65F6 Esc \u6E05\u7A7A",
		  // 0.27 功能9：命令面板（Ctrl/⌘+K 前门）——条目动作复用既有按钮 handler，数字=面板内直达
		  paletteTitle: "\u547D\u4EE4\u9762\u677F",
		  palettePlaceholder: "\u8F93\u5165\u4EE5\u7B5B\u9009\u547D\u4EE4\u2026\uFF08\u2191/\u2193 \u9009\uFF0CEnter \u6267\u884C\uFF0CEsc \u5173\uFF09",
		  paletteEmpty: "\u65E0\u5339\u914D\u547D\u4EE4\u2014\u2014\u6362\u4E2A\u8BCD\u8BD5\u8BD5",
		  cmdTakeover: "\u4E00\u952E\u63A5\u7BA1\uFF08\u4F1A\u8BDD\u6D4F\u89C8\u5668\u9996\u4E2A\u4F1A\u8BDD\uFF09",
		  cmdTakeoverKeywords: "\u63A5\u7BA1 take over \u6D4F\u89C8",
		  cmdSettings: "\u6253\u5F00\u8BBE\u7F6E",
		  cmdSettingsKeywords: "\u8BBE\u7F6E settings \u504F\u597D",
		  chipAll: "\u5168\u90E8",
		  newOnlyChip: "\u53EA\u770B\u65B0\u5361",
		  newOnlyAria: "\u53EA\u663E\u793A\u6CA1\u5C55\u5F00\u770B\u8FC7\u7684\u5361",
		  chipSourceAria: "\u6309\u6765\u6E90\u7B5B\u9009\u5F85\u53D6\u4EF6",
		  filterEmpty: "\u6CA1\u6709\u5339\u914D\u7684\u5361\u7247\u2014\u2014\u6E05\u7A7A\u8FC7\u6EE4\u6846\u53EF\u6062\u590D\u5168\u90E8",
		  newBadge: "\u65B0",
		  groupCount: "\u5171 {n} \u5F20",
		  groupAria: "{title}\uFF0C\u5171 {n} \u5F20",
		  unknownSource: "\uFF08\u672A\u77E5\u6765\u6E90\uFF09",
		  lowInfoGroup: "\u7591\u4F3C\u7A7A\u5361\uFF08{n}\uFF09\u2014\u2014\u5185\u5BB9\u5168\u662F\u5360\u4F4D\u6A21\u677F\uFF0C\u591A\u534A\u662F\u8BEF\u64CD\u4F5C\u751F\u6210\u7684",
		  lowInfoBadge: "\u7A7A\u5361\uFF1F",
		  exportCard: "\u5BFC\u51FA .md",
		  exportCardTitle: "\u4E0B\u8F7D\u8BE5\u5361\u7247\u4E3A .md\uFF08frontmatter + \u516D\u6BB5\uFF1Bstate \u672A\u542B\u7684\u6BB5\u5168\u6587\u5C31\u5730\u6CE8\u660E\uFF0C\u4E0D\u81C6\u9020\uFF09",
		  exportAll: "\u5BFC\u51FA\u5168\u90E8",
		  exportAllTitle: "\u628A\u5168\u90E8\u5F85\u53D6\u4EF6\u5361\u7247\u62FC\u6210\u4E00\u4E2A .md \u4E0B\u8F7D\uFF08\u96F6\u4F9D\u8D56\uFF0C\u7EAF\u524D\u7AEF\u751F\u6210\uFF09",
		  exportMenu: "\u5BFC\u51FA \u25BE",
		  exportMenuAria: "\u5BFC\u51FA\u83DC\u5355\uFF1A\u5168\u90E8\u5361\u7247 .md \u6216 HTML \u62A5\u544A",
		  exportNoteTop: "> \u672C\u6587\u4EF6\u7531 dsh-takeover \u5BFC\u51FA\uFF0C\u4EC5\u542B\u6536\u4EF6\u7BB1 state \u63D0\u4F9B\u7684\u5B57\u6BB5\uFF1A\u7F16\u53F7 / \u6765\u6E90 / \u6807\u9898 / \u9879\u76EE / \u63A8\u9001\u65F6\u95F4\uFF0C\u4EE5\u53CA\u300C\u76EE\u6807\u300D\u6BB5\u9884\u89C8\uFF08\u670D\u52A1\u7AEF\u622A 240 \u5B57\uFF1B\u76EE\u6807\u6BB5\u4E3A\u7A7A\u65F6\u56DE\u9000\u300C\u505A\u5230\u54EA\u300D\u6BB5\uFF09\u3002\u6765\u6E90\u4F1A\u8BDD\u3001cwd\u3001git \u5FEB\u7167\u3001tasks \u4E0E\u5176\u4F59\u4E94\u6BB5\u5168\u6587\u4E0D\u5728 state \u5185\uFF0C\u672A\u4F5C\u81C6\u9020\u2014\u2014\u5B8C\u6574\u5361\u7247\u8BF7\u56DE\u4F1A\u8BDD\u7528 /inbox \u53D6\u4EF6\u3002",
		  exportSectionMissing: "\uFF08\u8BE5\u6BB5\u5168\u6587\u4E0D\u5728\u6B64\u6587\u4EF6\uFF1A\u8BBE\u7F6E\u5361 state \u672A\u63D0\u4F9B\u3002\u56DE\u4F1A\u8BDD\u7528 /inbox \u53D6\u4EF6\u67E5\u770B\u5B8C\u6574\u5361\u7247\u3002\uFF09",
		  exportHtml: "\u5BFC\u51FA HTML \u62A5\u544A",
		  exportHtmlTitle: "\u751F\u6210\u81EA\u5305\u542B\u5355\u6587\u4EF6 HTML \u62A5\u544A\u5E76\u4E0B\u8F7D\uFF08\u4E8C\u5341\u4E09\u5BB6\u652F\u6301\u77E9\u9635 + \u5168\u90E8\u5F85\u53D6\u4EF6\u5361\u7247 + \u5DF2\u6D88\u8D39\u8BA1\u6570\uFF1B\u96F6\u4F9D\u8D56\u7EAF\u524D\u7AEF\u751F\u6210\uFF0C\u5185\u5BB9\u4E0E state \u9010\u5B57\u6BB5\u4E00\u81F4\uFF09",
		  envelopeArchived: "\u4FE1\u5C01\u9644\u4EF6 {v}",
		  envelopeArchivedTitle: "\u4FE1\u5C01\u9644\u4EF6\uFF1A\u5DF2\u6D88\u8D39\u5361\u7684\u968F\u5361\u9644\u4EF6\uFF08\u673A\u5668\u4FE1\u5C01 JSON\uFF09\u603B\u5B57\u7B26\u6570\uFF0C\u53D6\u4EF6\u65F6\u7528\u4E8E\u6838\u5BF9\u73AF\u5883",
		  coverageBadge: "\u8FDB\u5C55\u53EF\u67E5\u8BC1 {v}",
		  coverageBadgeTitle: "\u8D26\u672C\u8986\u76D6\uFF1A\u300C\u505A\u5230\u54EA\u300D\u6BB5\u5E26\u8BC1\u636E\u72B6\u6001\u7684\u9648\u8FF0\u5360\u6BD4\uFF08x/y\uFF09\u2014\u2014\u5386\u53F2\u6C47\u62A5\u6C38\u8FDC\u5EFA\u8BAE\u5148\u6838\u5BF9\u518D\u6267\u884C\uFF08\u8BC1\u636E\u72B6\u6001\u5206\u7EA7\u89C1\u8BBE\u7F6E\u5361\u300C\u5F00\u5173\u8BED\u4E49\u300D\u9875\u7B7E\uFF09",
		  matrixTitle: "\u652F\u6301\u77E9\u9635\uFF08\u4E8C\u5341\u4E09\u5BB6\u8BFB\u53D6\u5668\uFF09",
		  browserTitle: "\u5916\u90E8\u4F1A\u8BDD\u6D4F\u89C8\u5668",
		  sidebarTabTitle: "\u63A5\u529B",
		  sidebarTabDesc: "\u6D4F\u89C8\u4E8C\u5341\u4E09\u5BB6\u5916\u90E8 agent \u4F1A\u8BDD\u3001\u4E00\u952E\u63A5\u7BA1\u4E0E\u4F1A\u8BDD\u6536\u4EF6\u7BB1\u2014\u2014agent \u4E4B\u95F4\u4F20\u4E0A\u4E0B\u6587\u63A5\u7740\u5E72",
		  // 0.27 功能11：常驻占用环（chip 旁 28px 环，70/85% 黄/红；点环开壳并落处置动作）
		  orbTitle: "\u4E0A\u4E0B\u6587\u5360\u7528 {n}%\u2014\u2014\u70B9\u5F00\u5DE5\u4F5C\u53F0\u5E76\u76F4\u8FBE\u5904\u7F6E\u52A8\u4F5C",
		  popoverTitle: "\u63A5\u529B\u5DE5\u4F5C\u53F0",
		  popoverSubtitle: "\u5728\u591A\u4E2A agent \u4E4B\u95F4\u63A5\u529B\u5E72\u6D3B\uFF1A\u63A5\u7BA1\u5916\u90E8\u4F1A\u8BDD\u63A5\u7740\u8DD1\u3001\u628A\u5F53\u524D\u4F1A\u8BDD\u4EA4\u63A5\u51FA\u53BB\u3001\u7528\u6536\u4EF6\u7BB1\u4F20\u4EA4\u63A5\u5361\u3002",
		  onboard1: "\u5728\u53F3\u4FA7\u70B9\u4E00\u5BB6 agent \u7684\u540D\u5B57\uFF0C\u6D4F\u89C8\u5B83\u7684\u6700\u8FD1\u4F1A\u8BDD",
		  onboard2: "\u70B9\u300C\u63A5\u7BA1\u300D\uFF0C\u65B0\u4F1A\u8BDD\u81EA\u52A8\u63A5\u7740\u8DD1",
		  onboard3: "\u5E72\u5B8C\u70B9\u300C\u4EA4\u63A5\u51FA\u53BB\u300D\uFF0C\u628A\u6D3B\u5BC4\u5B58\u7ED9\u4E0B\u4E00\u68D2",
		  onboardDone: "\u77E5\u9053\u4E86",
		  closeBtn: "\u5173\u95ED",
		  // 工作台重排（导航轨 + 四视图，DESIGN.md §5）
		  navAria: "\u5DE5\u4F5C\u53F0\u89C6\u56FE",
		  navInbox: "\u6536\u4EF6\u7BB1",
		  navBrowser: "\u4F1A\u8BDD\u6D4F\u89C8\u5668",
		  navGuide: "\u4E0A\u624B\u6307\u5357",
		  navBrowserBadgeTitle: "\u9ED8\u8BA4\u524D\u7F6E\u5BB6\uFF08{label}\uFF09\u7684\u672C\u5730\u4F1A\u8BDD\u6570\uFF1B\u5728\u89C6\u56FE\u91CC\u6362\u5BB6\u540E\u4EE5\u89C6\u56FE\u5185 chips \u4E3A\u51C6",
		  tilePending: "\u5F85\u53D6\u4EF6",
		  tileArchived: "\u5DF2\u5B58\u6863",
		  tileCoverage: "\u8FDB\u5C55\u53EF\u67E5\u8BC1",
		  tileEnvelope: "\u4FE1\u5C01\u9644\u4EF6",
		  tileRejected: "\u62D2\u6536",
		  tileDup: "\u91CD\u590D",
		  viewInboxSub: "{n} \u5F20\u5F85\u53D6\u4EF6 \xB7 \u6D88\u8D39\u5373\u5F03 \xB7 \u8D26\u672C\u53EF\u67E5\u8BC1",
		  // 卡链历史（收件箱视图「历史」块）：archived/ 已归档卡的接力账本回查
		  historyTitle: "\u5386\u53F2\uFF08\u5361\u94FE\uFF09",
		  historyToggleAria: "\u5C55\u5F00\u56DE\u67E5\u5DF2\u5F52\u6863\u7684\u4EA4\u63A5\u5361\uFF08\u53D6\u4EF6/\u5FFD\u7565\u8FC7\u7684\u5361\uFF09",
		  historyBadgeTitle: "archived/ \u76EE\u5F55\u5DF2\u5F52\u6863\u5361\u6570\uFF08\u6EDA\u52A8\u4FDD\u7559\u6700\u8FD1 50 \u5F20\uFF09",
		  historyLoading: "\u8BFB\u53D6\u4E2D\u2026",
		  historyEmpty: "\u6682\u65E0\u5F52\u6863\u5361\u2014\u2014\u53D6\u4EF6\u6216\u5FFD\u7565\u8FC7\u7684\u5361\u4F1A\u8FDB ~/.handoff/archived/\uFF08\u6EDA\u52A8\u4FDD\u7559\u6700\u8FD1 50 \u5F20\uFF0C\u66F4\u65E9\u7684\u81EA\u52A8\u6E05\u7406\uFF09\u3002",
		  historyLoadFail: "\u5386\u53F2\u8BFB\u53D6\u5931\u8D25\uFF1A{error}",
		  historyStopLabel: "\u505C\u5728",
		  historyStopEmpty: "\uFF08\u65E0\u505C\u70B9\u8BB0\u5F55\uFF09",
		  historyChainLabel: "\u63A5\u66FF",
		  historyHint: "\u2014\u2014 \u6458\u8981\u622A\u81EA\u5F52\u6863\u5361\u300C\u505C\u5728\u54EA\u300D\u6BB5\uFF08\u670D\u52A1\u7AEF\u622A 120 \u5B57\uFF09\uFF1B\u5B8C\u6574\u5185\u5BB9\u53EF\u5728\u4F1A\u8BDD\u91CC\u7528 handoff_inbox\uFF08action=history\uFF09\u6309\u7F16\u53F7\u56DE\u67E5\u3002",
		  viewMemorySub: "\u628A\u957F\u671F\u8BB0\u5FC6\u968F\u4EA4\u63A5\u5361\u5E26\u7ED9\u5BF9\u9762",
		  versionTitle: "\u63D2\u4EF6\u7248\u672C\uFF08\u6784\u5EFA\u671F\u6CE8\u5165 package.json\uFF09",
		  targetGroupLabel: "\u4EA4\u63A5\u7ED9\u8C01\uFF1A",
		  browserGroupLabel: "\u6D4F\u89C8\u8C01\u5BB6\u7684\u4F1A\u8BDD\uFF1A",
		  sendBtnTo: "\u4EA4\u63A5\u7ED9 {label}",
		  settingsPointer: "\u6D4F\u89C8\u4E0E\u4E00\u952E\u63A5\u7BA1\u5728\u4F1A\u8BDD\u8F93\u5165\u6846\u5185\uFF1A\u70B9\u300C\u63A5\u529B\u300D\u6309\u94AE\u5C55\u5F00\u5DE5\u4F5C\u53F0\u3002",
		  browserHint: "\u70B9\u4E00\u5BB6 agent \u7684\u540D\u5B57\uFF0C\u5217\u51FA\u5B83\u5728\u672C\u673A\u7684\u6700\u8FD1\u4F1A\u8BDD\uFF1B\u70B9\u300C\u63A5\u7BA1\u300D\u76F4\u63A5\u5F00\u65B0\u4F1A\u8BDD\u63A5\u7740\u8DD1\u3002",
		  actionSegAria: "\u63A5\u529B\u52A8\u4F5C\uFF1A\u6D4F\u89C8\u4F1A\u8BDD / \u4EA4\u63A5\u51FA\u53BB / \u8BB0\u5FC6\u5FEB\u7167",
		  browserPick: "\u70B9\u4E0A\u9762\u4EFB\u610F\u4E00\u5BB6\u5F00\u59CB\u6D4F\u89C8\u2014\u2014\u70B9\u8C01\u8BFB\u8C01\uFF0C\u4E0D\u4F1A\u81EA\u52A8\u626B\u63CF\u3002",
		  browserEmpty: "\u8BE5\u8BFB\u53D6\u5668\u672C\u673A\u6CA1\u6709\u53D1\u73B0\u4F1A\u8BDD",
		  browserTotal: "\u5171 {m} \u4E2A\uFF0C\u663E\u793A\u6700\u8FD1 {n} \u4E2A",
		  browserNote: "\u63D0\u793A\uFF1A{note}",
		  browserChipAria: "\u9009\u62E9\u8981\u6D4F\u89C8\u7684\u8BFB\u53D6\u5668",
		  browserFilterEmpty: "\u6CA1\u6709\u5339\u914D\u7684\u4F1A\u8BDD\u2014\u2014\u6E05\u7A7A\u8FC7\u6EE4\u6846\u53EF\u6062\u590D\u5168\u90E8",
		  browserDisabledTitle: "{label} \u5DF2\u505C\u7528\u6216\u672C\u673A\u4E0D\u652F\u6301\uFF0C\u4E0D\u53EF\u6D4F\u89C8",
		  filterSessionsPlaceholder: "\u8FC7\u6EE4\uFF1A\u6807\u9898 / \u76EE\u5F55 / id\u2026",
		  filterSessionsAria: "\u5916\u90E8\u4F1A\u8BDD\u5373\u65F6\u8FC7\u6EE4\uFF08\u5339\u914D\u6807\u9898\u3001\u76EE\u5F55\u6216 id\uFF0C\u6E05\u7A7A\u5373\u6062\u590D\u5168\u90E8\uFF09",
		  takeoverBtn: "\u63A5\u7BA1",
		  takeoverTitle: "\u4E00\u952E\u6295\u9012\u5230\u65B0\u4F1A\u8BDD\uFF08\u5931\u8D25\u81EA\u52A8\u9000\u56DE\u590D\u5236\u6307\u4EE4\uFF09",
		  depositBtn: "\u63A5\u7BA1\u5E76\u5BC4\u5B58",
		  depositTitle: "\u63A5\u7BA1\u5230\u65B0\u4F1A\u8BDD\uFF0C\u5E76\u8BA9\u5B83\u5728\u5B8C\u6210\u540E\u628A\u4EA4\u63A5\u5361\u5BC4\u5B58\u8FDB\u6536\u4EF6\u7BB1\uFF08\u7ED9\u4E0B\u4E00\u68D2\uFF09\u3002",
		  deliveringBtn: "\u6295\u9012\u4E2D\u2026",
		  takeoverBusyBtn: "\u63A5\u7BA1\u4E2D\u2026",
		  takeoverDoneBtn: "\u5DF2\u63A5\u7BA1 \u2713",
		  inboxBusyBtn: "\u53D6\u4EF6\u4E2D\u2026",
		  deliveredBtn: "\u5DF2\u6295\u9012 \u2713",
		  fallbackCopyBtn: "\u6295\u9012\u5931\u8D25\uFF0C\u5DF2\u590D\u5236\u6307\u4EE4",
		  fallbackNotice: "\u6295\u9012\u5931\u8D25\uFF08{reason}\uFF09\uFF1A\u6307\u4EE4\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F\uFF0C\u7C98\u8FDB\u8F93\u5165\u6846\u5373\u53EF\u7EE7\u7EED\u3002",
		  fallbackCopyFail: "\u590D\u5236\u4E5F\u5931\u8D25",
		  copiedBtn: "\u5DF2\u590D\u5236 \u2713",
		  copyIdTitle: "\u70B9\u51FB\u590D\u5236\u5B8C\u6574\u4F1A\u8BDD id",
		  previewTurns: "\u8F6E\u6570 {n}\uFF08\u7528\u6237 {u}\uFF09",
		  previewFirst: "\u9996\u6761\u7528\u6237\u8BF7\u6C42",
		  previewTail: "\u5C3E\u90E8\u8FDB\u5C55",
		  previewStop: "\u505C\u5728\u54EA",
		  previewLoadFail: "\u9884\u89C8\u5931\u8D25",
		  deliveredNotice: "\u5DF2\u521B\u5EFA\u4F1A\u8BDD\u300C{title}\u300D\u5E76\u6295\u9012\u2014\u2014\u53BB\u4F1A\u8BDD\u6811\u70B9\u5B83\u67E5\u770B\u63A5\u7BA1\u8FDB\u5EA6",
		  deliveredNoticeNav: "\u5DF2\u521B\u5EFA\u4F1A\u8BDD\u300C{title}\u300D\u5E76\u6295\u9012\uFF0C\u5DF2\u4E3A\u4F60\u5207\u6362\u2014\u2014\u5173\u6389\u672C\u9762\u677F\u5373\u53EF\u770B\u63A5\u7BA1\u8FDB\u5EA6",
		  inboxTakeBtn: "\u4E00\u952E\u53D6\u4EF6",
		  inboxTakeTitle: "\u65B0\u5EFA\u4F1A\u8BDD\u5E76\u6295\u9012 /inbox\uFF08\u6D88\u8D39\u5373\u5F03\uFF09",
		  chainBadge: "\u2190 \u63A5\u529B\u81EA {id}",
		  chainBadgeTitle: "\u672C\u5361\u63A5\u66FF\u524D\u7F6E\u5361 {id}\uFF08\u63A5\u529B\u94FE\uFF09",
		  chainFilterBtn: "\u53EA\u770B\u6B64\u94FE",
		  chainFilterTitle: "\u628A\u8FC7\u6EE4\u8BCD\u8BBE\u4E3A {id}\uFF0C\u53EA\u770B\u8FD9\u6761\u63A5\u529B\u94FE\u7684\u76F8\u5173\u5361",
		  subagentBadge: "\u5B50\u4EE3\u7406",
		  subagentGroup: "\u5B50\u4EE3\u7406\u4F1A\u8BDD\uFF08{n}\uFF09",
		  facetCwdAria: "\u6309\u9879\u76EE\u7B5B\u9009\u4F1A\u8BDD",
		  sessionsCount: "{n} \u4E2A\u4F1A\u8BDD",
		  sessionsProbeFail: "\u4F1A\u8BDD\u6570\u63A2\u6D4B\u5931\u8D25",
		  unsupported: "\u672C\u673A\u4E0D\u652F\u6301",
		  unsupportedNote: "\u672C\u673A\u4E0D\u652F\u6301\uFF1A{note}",
		  exportsBadge: "\u2601 \u5BFC\u51FA {n}",
		  exportsBadgeTitle: "\u4E91\u7AEF\u5BFC\u51FA\u843D\u76D8\uFF1A~/.handoff/exports/{name}/ \u4E0B\u6709 {n} \u4E2A\u5BFC\u51FA\u6587\u4EF6\uFF0C\u8BFB\u53D6\u5668\u5DF2\u5E76\u7F51\uFF08\u5BFC\u51FA\u6210\u6587\u4EF6\u7684\u4E91\u7AEF\u4F1A\u8BDD\u76F4\u63A5\u53EF\u8BFB\uFF09",
		  pillOk: "\u652F\u6301",
		  pillNo: "\u4E0D\u53EF\u7528",
		  // 黄=待确认（DESIGN.md §2 状态三色纪律）：目录存在但 0 会话（假 0 哨兵）/ 会话数探测失败
		  pillPending: "\u5F85\u786E\u8BA4",
		  toggleDisable: "\u70B9\u51FB\u505C\u7528 {label}\uFF08foreign_session_read \u5C06\u8FD4\u56DE\u300C\u5DF2\u505C\u7528\u300D\uFF09",
		  toggleEnable: "\u70B9\u51FB\u542F\u7528 {label}",
		  toggleAria: "{label}\uFF08{id}\uFF09\u8BFB\u53D6\u5F00\u5173",
		  // 设置卡三段页签（DESIGN.md §4 设置卡页签）
		  tabsAria: "\u8BBE\u7F6E\u5361\u5206\u533A\uFF1A\u547D\u4EE4\u901F\u89C8 / \u652F\u6301\u77E9\u9635 / \u5F00\u5173\u8BED\u4E49",
		  tabCmds: "\u547D\u4EE4\u901F\u89C8",
		  tabMatrix: "\u652F\u6301\u77E9\u9635",
		  tabSemantics: "\u5F00\u5173\u8BED\u4E49",
		  noteSummary: "\u{1F4A1} \u5F00\u5173\u8BED\u4E49\u8BF4\u660E",
		  noteBody: "\u5173\u6389\u7684 provider\uFF1Aforeign_session_read \u5BF9\u8BE5\u5BB6\u8FD4\u56DE\u89C4\u8303\u9519\u8BEF\u503C\u300C\u5DF2\u505C\u7528\u300D\uFF1B/resume-* \u5BF9\u5E94 skill \u7684\u6307\u5F15\u6587\u672C\u4E3A\u9759\u6001\u5185\u5BB9\uFF0C\u505C\u7528\u72B6\u6001\u7531\u5DE5\u5177\u62A5\u9519\u515C\u4F4F\uFF0C\u6A21\u578B\u53EF\u89C1\u3002\u4F1A\u8BDD\u6570\u4E3A 0 \u7684\u7070\u8272\u884C\u8868\u793A\u8BE5\u5BB6\u672C\u673A\u672A\u88C5\u6216\u6682\u65E0\u4F1A\u8BDD\uFF0C\u5F00\u5173\u4FDD\u7559\u4F46\u65E0\u6570\u636E\u53EF\u8BFB\u3002",
		  noteBodyPending: "\u72B6\u6001 pill\uFF1A\u7EFF\u300C\u652F\u6301\u300D= \u8BFB\u53D6\u5668\u53EF\u7528\u4E14\u53D1\u73B0\u4E86\u4F1A\u8BDD\uFF1B\u9EC4\u300C\u5F85\u786E\u8BA4\u300D= \u5B58\u50A8\u76EE\u5F55\u5B58\u5728\u4F46\u672A\u53D1\u73B0\u4F1A\u8BDD\uFF08\u4E0A\u6E38\u53EF\u80FD\u8FC1\u79FB\u4E86\u5B58\u50A8\u5E03\u5C40\uFF09\u6216\u4F1A\u8BDD\u6570\u63A2\u6D4B\u5931\u8D25\u2014\u2014\u4E0D\u7B49\u4E8E\u6545\u969C\uFF0C\u60AC\u6D6E\u8BE5\u884C\u770B\u63D0\u793A\uFF1B\u9EC4\u300C\u4E0D\u53EF\u7528\u300D= \u672C\u673A\u4E0D\u652F\u6301\u8BE5\u8BFB\u53D6\u5668\u3002",
		  // 0.27 支柱③功能12：概念渐进披露——四态/tombstone/T8/三态裁决只在此二级页签出现，
		  // 口径逐句对齐 README（四态账本 §卡片/三态裁决 §信任/归档 tombstone §命令表/T8 §写入承诺）
		  semWhyTitle: "\u4E3A\u4EC0\u4E48\u8FD9\u4E48\u6807\uFF1F",
		  semWhyStates: "\u56DB\u6001\u8BC1\u636E\u8D26\u672C\uFF1A\u5361\u4E0A\u6BCF\u6761\u5173\u952E\u9648\u8FF0\u90FD\u6807\u4E86\u8BC1\u636E\u72B6\u6001\u2014\u2014CURRENT_OBSERVED\uFF08\u5F53\u4E0B\u4E8B\u5B9E\uFF09/ HISTORY_REPORTED\uFF08\u5386\u53F2\u6C47\u62A5\uFF09/ MISMATCH\uFF08\u4E0D\u7B26\uFF09/ UNAVAILABLE\uFF08\u4E0D\u53EF\u7528\uFF09\uFF1B\u5386\u53F2\u9648\u8FF0\u4E0D\u5192\u5145\u5F53\u4E0B\u4E8B\u5B9E\uFF0C\u5148\u6838\u5BF9\u518D\u6267\u884C\u3002",
		  semWhyVerdict: "\u7B7E\u540D\u4E09\u6001\u88C1\u51B3\uFF1A\u53D6\u4EF6\u4FA7\u6309\u4FE1\u5C01\u7B7E\u540D\u7ED9 ok / tampered / no-key \u4E09\u6001\u2014\u2014\u7BE1\u6539\u53EF\u68C0\u51FA\u3001\u8DE8\u4FE1\u4EFB\u57DF\u4E0D\u8BEF\u62A5\u3002",
		  semWhyTombstone: "\u5F52\u6863 tombstone\uFF1A\u5DF2\u6D88\u8D39\u7684\u5361\u8FDB archived/ \u4F5C tombstone\u2014\u2014\u4E0D\u5728\u53E6\u4E00\u53F0\u673A\u5668\u91CD\u653E\u3002",
		  semWhyT8: "T8 \u786C\u7EBF\uFF1A\u5916\u90E8 harness \u7684\u4F1A\u8BDD\u5B58\u50A8\u6C38\u4E0D\u5199\uFF08\u5A01\u80C1\u6A21\u578B T8\uFF09\u2014\u2014\u8BFB\u53D6\u96F6\u5199\u5165\uFF0C\u539F\u6587\u4E0D\u8FDB\u5361\u7247\u3001\u5361\u91CC\u53EA\u6709\u6307\u9488\u3002",
		  loading: "\u52A0\u8F7D\u4E2D\u2026",
		  noTime: "\uFF08\u65E0\u65F6\u95F4\uFF09",
		  renderErrorTitle: "dsh-takeover \u6E32\u67D3\u51FA\u9519\uFF08\u628A\u4E0B\u9762\u8FD9\u6BB5\u53D1\u7ED9\u7EF4\u62A4\u8005\uFF09",
		  reportTitle: "dsh-takeover \u4EA4\u63A5\u62A5\u544A",
		  reportSubtitle: "\u4F1A\u8BDD\u63A5\u7BA1\u6536\u4EF6\u7BB1\u5FEB\u7167\uFF08\u4E8C\u5341\u4E09\u5BB6\u8BFB\u53D6\u5668 \xB7 \u5F85\u53D6\u4EF6\u5361\u7247 \xB7 \u5DF2\u6D88\u8D39\u8BA1\u6570\uFF09",
		  reportGenerated: "\u751F\u6210\u4E8E {n}",
		  reportNote: "\u672C\u62A5\u544A\u7531 dsh-takeover \u8BBE\u7F6E\u5361\u5BFC\u51FA\uFF0C\u4E3A\u81EA\u5305\u542B\u5355\u6587\u4EF6 HTML\uFF0C\u5185\u5BB9\u4EC5\u6765\u81EA /dsh-takeover/state \u5F53\u524D\u8FD4\u56DE\uFF1A\u5F85\u53D6\u4EF6\u5361\u7247\uFF08\u7F16\u53F7 / \u6765\u6E90 / \u6807\u9898 / \u9879\u76EE / \u63A8\u9001\u65F6\u95F4\u4E0E\u300C\u76EE\u6807\u300D\u6BB5\u9884\u89C8\uFF09\u3001\u4E8C\u5341\u4E09\u5BB6\u652F\u6301\u77E9\u9635\u4E0E\u5DF2\u6D88\u8D39\u8BA1\u6570\u3002\u5361\u7247\u5176\u4F59\u4E94\u6BB5\u5168\u6587\u3001\u6765\u6E90\u4F1A\u8BDD\u4E0E git \u5FEB\u7167\u4E0D\u5728 state \u5185\uFF0C\u672A\u4F5C\u81C6\u9020\u2014\u2014\u5B8C\u6574\u5361\u7247\u8BF7\u56DE\u4F1A\u8BDD\u7528 /inbox \u53D6\u4EF6\u3002",
		  reportStatPending: "\u5F85\u53D6\u4EF6",
		  reportStatArchived: "\u5DF2\u5B58\u6863",
		  reportStatProviders: "\u8BFB\u53D6\u5668\uFF08\u5DF2\u542F\u7528/\u603B\u6570\uFF09",
		  reportPendingEmpty: "\u6536\u4EF6\u7BB1\u4E3A\u7A7A\u2014\u2014\u5F53\u524D\u6CA1\u6709\u5F85\u53D6\u4EF6\u5361\u7247\u3002",
		  reportSkipped: "\u53E6\u6709 {n} \u5F20\u65E0\u6CD5\u89E3\u6790\u7684\u5361\u7247\u88AB\u8DF3\u8FC7\uFF08\u4E0D\u8BA1\u5165\u4E0B\u65B9\u5217\u8868\uFF09",
		  reportLabelFrom: "\u6765\u6E90",
		  reportLabelProject: "\u9879\u76EE",
		  reportLabelTime: "\u63A8\u9001\u65F6\u95F4",
		  reportLabelPreview: "\u76EE\u6807\u9884\u89C8",
		  reportDisabled: "\u5DF2\u505C\u7528",
		  // 交接出去（outbound）
		  sendTitle: "\u4EA4\u63A5\u51FA\u53BB",
		  sendHint: "\u628A\u5F53\u524D\u4F1A\u8BDD\u4EA4\u7ED9\u522B\u7684 agent \u7EE7\u7EED\u5E72\uFF1A\u70B9\u4E00\u4E0B\uFF0C\u5BC4\u5B58\u6307\u4EE4\u9001\u8FDB\u672C\u4F1A\u8BDD\uFF0C\u5361\u7247\u843D\u5171\u4EAB\u6536\u4EF6\u7BB1\uFF0C\u5BF9\u9762\u7167\u53D6\u4EF6\u6307\u4EE4\u63A5\u624B\u3002",
		  sendHintCopy: "\u628A\u5F53\u524D\u4F1A\u8BDD\u4EA4\u7ED9\u522B\u7684 agent \u7EE7\u7EED\u5E72\uFF1A\u590D\u5236\u5BC4\u5B58\u6307\u4EE4\u7C98\u8FDB\u5F53\u524D\u4F1A\u8BDD\u8F93\u5165\u6846\uFF0C\u5361\u7247\u843D\u5171\u4EAB\u6536\u4EF6\u7BB1\uFF0C\u5BF9\u9762\u7167\u53D6\u4EF6\u6307\u4EE4\u63A5\u624B\u3002",
		  sendBtn: "\u4EA4\u63A5\u51FA\u53BB",
		  sendBtnTitle: "\u70B9\u51FB\u540E\u628A\u5BC4\u5B58\u6307\u4EE4\u6392\u8FDB\u672C\u4F1A\u8BDD\u961F\u5217\uFF0C\u672C\u8F6E\u56DE\u590D\u7ED3\u675F\u540E\u7531 agent \u6267\u884C\u5BC4\u5B58\u3002",
		  sendBusy: "\u6295\u9012\u4E2D\u2026",
		  sentNotice: "\u5DF2\u6295\u8FDB\u5F53\u524D\u4F1A\u8BDD\uFF1Aagent \u6B63\u5728\u84B8\u998F\u5BC4\u5B58\uFF0C\u5361\u7247\u7A0D\u540E\u51FA\u73B0\u5728\u6536\u4EF6\u7BB1\u3002",
		  sendCopiedNotice: "\u5BC4\u5B58\u6307\u4EE4\u5DF2\u590D\u5236\uFF1A\u7C98\u8FDB\u5F53\u524D\u4F1A\u8BDD\u8F93\u5165\u6846\u5373\u53EF\u5BC4\u5B58\u3002",
		  sendFallbackNotice: "\u4E00\u952E\u6295\u9012\u5931\u8D25\uFF0C\u5BC4\u5B58\u6307\u4EE4\u5DF2\u590D\u5236\uFF08\u7C98\u8FDB\u8F93\u5165\u6846\u6548\u679C\u76F8\u540C\uFF09",
		  pickupGuideTitle: "\u5BF9\u9762\u600E\u4E48\u63A5\uFF1F\uFF08\u53D6\u4EF6\u6307\u5F15\uFF09",
		  pickupGuideIntro: "\u5728 {label} \u7684\u8F93\u5165\u6846\u91CC\u7C98\u8D34\u4E0B\u9762\u8FD9\u53E5\uFF08\u628A\u300C\u5361\u7247\u7F16\u53F7\u300D\u6362\u6210\u65B0\u5361\u7684\u7F16\u53F7\uFF09\uFF1A",
		  pickupGuideDsh: "\u5BF9\u9762\u82E5\u662F\u88C5\u4E86\u672C\u63D2\u4EF6\u7684 DSH\uFF1A\u76F4\u63A5\u5728\u5DE5\u4F5C\u53F0\u6536\u4EF6\u7BB1\u70B9\u300C\u4E00\u952E\u53D6\u4EF6\u300D\u3002",
		  // 记忆快照
		  memoryTitle: "\u8BB0\u5FC6\u5FEB\u7167",
		  memoryHint: "\u628A\u5404 agent \u7684\u8BB0\u5FC6\u6587\u4EF6\uFF08CLAUDE.md / AGENTS.md\u2026\uFF09\u6253\u5305\u6210\u4E00\u5F20\u4EA4\u63A5\u5361\u2014\u2014\u4F1A\u8BDD\u80FD\u4EA4\u63A5\uFF0C\u8BB0\u5FC6\u4E5F\u80FD\u3002\u5BF9\u65B9\u53D6\u4EF6\u540E\uFF0C\u7167\u5361\u91CC\u7684\u300C\u5EFA\u8BAE\u52A0\u8F7D\u300D\u5E76\u5165\u81EA\u5DF1\u7684\u8BB0\u5FC6\u6587\u4EF6\u3002",
		  memoryExpandHint: "\u5C55\u5F00\u81EA\u52A8\u626B\u63CF\u672C\u673A\u8BB0\u5FC6\u6587\u4EF6\u2026",
		  memoryScanning: "\u626B\u63CF\u4E2D\u2026",
		  memoryNone: "\u6CA1\u53D1\u73B0\u5DF2\u5B58\u5728\u7684\u8BB0\u5FC6\u6587\u4EF6\uFF08\u8DEF\u5F84\u65E0\u516C\u5F00\u60EF\u4F8B\u7684\u5BB6\u4E0D\u626B\uFF0C\u4E0D\u4EE3\u8868\u4E0D\u652F\u6301\uFF09\u3002",
		  memoryMissingNote: "\u53E6\u6709 {n} \u5904\u5E38\u89C1\u8BB0\u5FC6\u8DEF\u5F84\u672C\u673A\u6CA1\u6709\u6587\u4EF6\uFF0C\u672A\u663E\u793A\u3002",
		  memoryPushBtn: "\u751F\u6210\u8BB0\u5FC6\u4EA4\u63A5\u5361\uFF08{n} \u4EFD\uFF09",
		  memoryPushBtnTitle: "\u52FE\u9009\u7684\u8BB0\u5FC6\u6253\u5305\u6210\u4E00\u5F20\u4EA4\u63A5\u5361\u5BC4\u5B58\u8FDB\u6536\u4EF6\u7BB1\uFF08\u654F\u611F\u4FE1\u606F\u68C0\u67E5\u4E0E\u8FDB\u5C55\u6807\u6CE8\u89C4\u5219\u4E0E\u4F1A\u8BDD\u5361\u76F8\u540C\uFF09",
		  memoryPushing: "\u51FA\u5361\u4E2D\u2026",
		  memoryPushedNotice: "\u8BB0\u5FC6\u4EA4\u63A5\u5361\u5DF2\u8FDB\u6536\u4EF6\u7BB1\uFF08{n} \u4EFD\u6765\u6E90\uFF09\u3002",
		  // 救生艇（lifeboat）：不经模型把当前会话运行态抢出成卡（收件箱工具行；有 sessionId 座位才渲染）
		  lifeboatBtn: "\u{1F6DF} \u6551\u751F\u8247",
		  lifeboatBusy: "\u62A2\u51FA\u4E2D\u2026",
		  lifeboatTitle: "\u4E0A\u4E0B\u6587\u70B8\u4E86\u4E5F\u4E0D\u6015\uFF1A\u4E0D\u7ECF\u6A21\u578B\uFF0C\u628A\u5F53\u524D\u4F1A\u8BDD\u7684\u4E8B\u4EF6\u6D41\u786E\u5B9A\u6027\u84B8\u998F\u6210\u4E00\u5F20\u4EA4\u63A5\u5361\u5BC4\u5B58\u8FDB\u6536\u4EF6\u7BB1\uFF08\u4E8B\u4EF6\u6D41\u8BFB\u4E0D\u51FA\u65F6\u5BC4\u515C\u5E95\u9AA8\u67B6\u5361\uFF09",
		  lifeboatNotice: "\u{1F6DF} \u5DF2\u62A2\u51FA\uFF1A\u5F53\u524D\u4F1A\u8BDD\u5DF2\u5BC4\u5B58\u6210\u5361 {id}\uFF08\u89C1\u6536\u4EF6\u7BB1\uFF09",
		  lifeboatSynced: "\uFF1B\u6362\u673A\u540C\u6B65\u5DF2\u5B8C\u6210",
		  lifeboatSyncFail: "\u6362\u673A\u540C\u6B65\u5931\u8D25",
		  // 新手帮助 / FAQ
		  helpTitle: "\u65B0\u624B\u5E2E\u52A9 / FAQ",
		  // 0.27 功能10：键盘语法速查表（? 速查——G 前缀跳视图/J K 移卡/Enter 接管；zh/en 全）
		  kbdTitle: "\u952E\u76D8\u901F\u67E5",
		  kbdRowViews: "\u8DF3\u89C6\u56FE\uFF1A\u6536\u4EF6\u7BB1 / \u4F1A\u8BDD\u6D4F\u89C8\u5668 / \u4EA4\u63A5\u51FA\u53BB / \u8BB0\u5FC6\u5FEB\u7167 / \u4E0A\u624B\u6307\u5357",
		  kbdRowCursor: "\u5728\u5F85\u53D6\u4EF6\u5361\u4E4B\u95F4\u4E0B\u79FB / \u4E0A\u79FB\u9009\u4E2D",
		  kbdRowTake: "\u63A5\u7BA1\u9009\u4E2D\u7684\u5361\uFF08\u540C\u300C\u4E00\u952E\u53D6\u4EF6\u300D\u6309\u94AE\uFF09",
		  kbdRowFilter: "\u805A\u7126\u6536\u4EF6\u7BB1\u8FC7\u6EE4\u6846",
		  kbdRowPalette: "\u6253\u5F00\u547D\u4EE4\u9762\u677F",
		  kbdRowRail: "\u5BFC\u822A\u8F68\u4E0A\u5FAA\u73AF\u5207\u89C6\u56FE\uFF08\u73B0\u6709\u884C\u4E3A\u4E0D\u53D8\uFF09",
		  kbdRowEsc: "\u5173\u9762\u677F / \u6E05\u7A7A\u8FC7\u6EE4\uFF08\u6709\u5B57\u65F6\u5148\u6E05\u7A7A\uFF09",
		  qa1q: "\u8FD9\u662F\u5E72\u4EC0\u4E48\u7684\uFF1F",
		  qa1a: "\u63A5\u529B\uFF1A\u628A\u4E00\u4E2A agent \u5E72\u5230\u4E00\u534A\u7684\u6D3B\u4EA4\u7ED9\u53E6\u4E00\u4E2A\u7EE7\u7EED\u2014\u2014\u4F1A\u8BDD\u3001\u8BB0\u5FC6\u90FD\u80FD\u4EA4\u3002\u65B9\u5411\u968F\u610F\uFF1A\u5916\u90E8 agent \u63A5\u8FDB DSH\uFF0CDSH \u4E5F\u80FD\u4EA4\u63A5\u51FA\u53BB\u7ED9\u5916\u90E8\u3002",
		  qa2q: "\u6536\u4EF6\u7BB1\u662F\u4EC0\u4E48\uFF1F",
		  qa2a: "\u4EA4\u63A5\u5361\u7684\u5B58\u653E\u5904\uFF08~/.handoff/pending/\uFF0C\u653E\u540C\u6B65\u76D8\u53EF\u8DE8\u673A\uFF09\u3002\u5BC4\u5B58 = \u653E\u5361\u8FDB\u53BB\uFF1B\u53D6\u4EF6 = \u6D88\u8D39\u5373\u53D6\uFF08\u5361\u79FB\u5165 archived\uFF0C\u4E0D\u91CD\u590D\u6D88\u8D39\uFF09\u3002",
		  qa3q: "\u300C\u63A5\u7BA1 / \u63A5\u7BA1\u5E76\u5BC4\u5B58 / \u4E00\u952E\u53D6\u4EF6\u300D\u5DEE\u5728\u54EA\uFF1F",
		  qa3a: "\u63A5\u7BA1 = \u5916\u90E8\u4F1A\u8BDD\u76F4\u63A5\u5728 DSH \u65B0\u4F1A\u8BDD\u91CC\u7EE7\u7EED\uFF1B\u63A5\u7BA1\u5E76\u5BC4\u5B58 = \u7EE7\u7EED\u4E4B\u4F59\u628A\u4EA4\u63A5\u5361\u7559\u8FDB\u6536\u4EF6\u7BB1\uFF08\u7ED9\u7B2C\u4E09\u68D2\uFF09\uFF1B\u4E00\u952E\u53D6\u4EF6 = \u4ECE\u6536\u4EF6\u7BB1\u62FF\u4E00\u5F20\u5361\u5F00\u5DE5\u3002",
		  qa4q: "\u300C\u53EF\u67E5\u8BC1 12/14\u300D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F",
		  qa4a: "\u5361\u91CC 14 \u6761\u8FDB\u5C55\u9648\u8FF0\u4E2D 12 \u6761\u6807\u4E86\u8BC1\u636E\u72B6\u6001\uFF08\u5F53\u4E0B\u4E8B\u5B9E / \u5386\u53F2\u6C47\u62A5 / \u4E0D\u7B26 / \u4E0D\u53EF\u7528\uFF09\u3002\u6BD4\u4F8B\u8D8A\u9AD8\u8D8A\u53EF\u4FE1\uFF1B\u6309\u7EAA\u5F8B\uFF0C\u300C\u5386\u53F2\u6C47\u62A5\u300D\u6C38\u8FDC\u5EFA\u8BAE\u5148\u6838\u5BF9\u518D\u6267\u884C\u3002",
		  qa5q: "\u300C\u673A\u5668\u4FE1\u5C01\u300D\u662F\u4EC0\u4E48\uFF1F",
		  qa5a: "\u968F\u5361\u5F52\u6863\u7684\u5C0F\u9644\u4EF6\uFF08JSON\uFF09\uFF1A\u6E90\u673A\u5668\u4FE1\u606F\u3001\u672A\u8DDF\u8E2A\u6587\u4EF6\u6E05\u5355\u3001\u6D4B\u8BD5\u63D0\u793A\u3002\u53D6\u4EF6\u65F6\u5E2E\u4F60\u6838\u5BF9\u73AF\u5883\uFF0C\u4E0D\u8FDB\u5165\u6A21\u578B\u4E0A\u4E0B\u6587\u3002",
		  qa6q: "\u300C\u2190 \u63A5\u529B\u81EA\u300D\u662F\u4EC0\u4E48\uFF1F",
		  qa6a: "\u63A5\u529B\u94FE\u6807\u8BB0\uFF1A\u8FD9\u5F20\u5361\u63A5\u66FF\u81EA\u524D\u4E00\u5F20\u5361\u3002\u70B9\u300C\u53EA\u770B\u6B64\u94FE\u300D\u53EF\u8FC7\u6EE4\u51FA\u540C\u4E00\u6761\u94FE\u4E0A\u7684\u76F8\u5173\u5361\uFF0C\u770B\u6E05\u4EFB\u52A1\u7684\u63A5\u529B\u5386\u53F2\u3002",
		  qa7q: "\u9690\u79C1\u600E\u4E48\u529E\uFF1F",
		  qa7a: "\u5168\u7A0B\u53EA\u8BFB\u672C\u673A\u6587\u4EF6\uFF1B\u6570\u636E\u53EA\u843D\u5728\u672C\u673A ~/.handoff/ \u76EE\u5F55\uFF08\u662F\u5426\u653E\u540C\u6B65\u76D8\u7531\u4F60\u51B3\u5B9A\uFF09\uFF0C\u4E0D\u4E0A\u4F20\u4EFB\u4F55\u670D\u52A1\u5668\u3002\u9762\u677F API \u53EA\u63A5\u53D7\u672C\u673A\u56DE\u73AF\u8FDE\u63A5\u3002",
		  qa8q: "\u4E09\u6B65\u4E0A\u624B\uFF1F",
		  qa8a: "\u2460 \u53F3\u680F\u70B9\u4E00\u5BB6\u5916\u90E8 agent\uFF08\u5982 Claude Code\uFF09\u770B\u5B83\u7684\u4F1A\u8BDD\uFF1B\u2461 \u70B9\u300C\u63A5\u7BA1\u300D\uFF0C\u65B0\u4F1A\u8BDD\u81EA\u52A8\u63A5\u7EED\uFF1B\u2462 \u5E72\u5B8C\u70B9\u300C\u4EA4\u63A5\u51FA\u53BB\u300D\uFF0C\u628A\u6D3B\u5BC4\u5B58\u7ED9\u4E0B\u4E00\u68D2\u3002",
		  // 0.27 功能12：卡面标记术语的二级解释（与 README 口径一致；完整版在设置卡「开关语义」页签）
		  qa9q: "\u5361\u4E0A\u7684\u6807\u8BB0\u672F\u8BED\uFF08\u56DB\u6001 / \u4E09\u6001\u88C1\u51B3 / tombstone / T8\uFF09\u662F\u4EC0\u4E48\u610F\u601D\uFF1F",
		  qa9a: "\u56DB\u6001\u8BC1\u636E\u8D26\u672C\uFF1A\u5361\u4E0A\u9648\u8FF0\u6807 CURRENT_OBSERVED / HISTORY_REPORTED / MISMATCH / UNAVAILABLE\uFF0C\u5386\u53F2\u9648\u8FF0\u4E0D\u5192\u5145\u5F53\u4E0B\u4E8B\u5B9E\uFF1B\u7B7E\u540D\u4E09\u6001\u88C1\u51B3\uFF1A\u53D6\u4EF6\u9A8C\u7B7E ok / tampered / no-key\uFF0C\u7BE1\u6539\u53EF\u68C0\u51FA\u3001\u8DE8\u4FE1\u4EFB\u57DF\u4E0D\u8BEF\u62A5\uFF1B\u5DF2\u6D88\u8D39\u7684\u5361\u7ECF archived tombstone \u4E0D\u5728\u53E6\u4E00\u53F0\u673A\u5668\u91CD\u653E\uFF1B\u5916\u90E8 harness \u7684\u4F1A\u8BDD\u5B58\u50A8\u6C38\u4E0D\u5199\uFF08\u5A01\u80C1\u6A21\u578B T8 \u786C\u7EBF\uFF09\uFF0C\u539F\u6587\u4E0D\u8FDB\u5361\u7247\u3001\u5361\u91CC\u53EA\u6709\u6307\u9488\u3002",
		  // 换机同步（0.2.0）：设置卡第四页签 + 概览瓦片
		  tabSync: "\u6362\u673A",
		  syncLead: "\u628A\u6536\u53D1\u4EF6\u7BB1\uFF08\u5F85\u53D6\u4EF6/\u5DF2\u5F52\u6863\u5361\u4E0E\u7B7E\u540D\u5BC6\u94A5\uFF09\u7ECF git \u4ED3\u5E93\u8DE8\u673A\u642C\u8FD0\uFF1A\u65E7\u673A\u5668\u5BC4\u5B58\u540E\u300C\u7ACB\u5373\u540C\u6B65\u300D\uFF0C\u65B0\u673A\u5668\u542F\u7528\u540C\u4E00\u4ED3\u5E93\u5730\u5740\u540E\u300C\u7ACB\u5373\u540C\u6B65\u300D\uFF0C\u5361\u5C31\u51FA\u73B0\u5728\u6536\u4EF6\u7BB1\u91CC\u3002",
		  syncNotConfigured: "\u5C1A\u672A\u542F\u7528\uFF1A\u586B\u4E00\u4E2A git \u4ED3\u5E93\u5730\u5740\uFF08\u79C1\u6709\u4ED3\u5E93\uFF1B\u51ED\u636E\u8D70\u7CFB\u7EDF git\uFF0C\u4E0D\u8FDB\u63D2\u4EF6\uFF09\u3002",
		  syncRemoteLabel: "\u4ED3\u5E93\u5730\u5740",
		  syncRemotePlaceholder: "https://github.com/you/handoff.git \xB7 git@host:path \xB7 \u672C\u5730\u8DEF\u5F84",
		  syncEnable: "\u542F\u7528\u540C\u6B65",
		  syncUpdate: "\u66F4\u65B0\u5730\u5740",
		  syncNowLabel: "\u7ACB\u5373\u540C\u6B65",
		  syncBusy: "\u540C\u6B65\u4E2D\u2026\uFF08git \u7F51\u7EDC\u64CD\u4F5C\uFF0C\u6700\u957F\u7EA6 1 \u5206\u949F\uFF09",
		  syncScopeNote: "\u540C\u6B65\u8303\u56F4\uFF1Apending/ \u4E0E archived/ \u5168\u90E8\u5361\u4E0E\u673A\u5668\u4FE1\u5C01 + \u7B7E\u540D\u5BC6\u94A5\uFF1B\u673A\u5668\u672C\u5730\u8BB0\u5F55\uFF08\u751F\u547D\u5468\u671F\u65E5\u5FD7/\u53D6\u4EF6\u6EAF\u6E90/\u63D2\u4EF6\u5F00\u5173\uFF09\u4E0D\u53C2\u4E0E\u3002\u5DF2\u6D88\u8D39\u7684\u5361\u7ECF\u5F52\u6863 tombstone \u4E0D\u5728\u53E6\u4E00\u53F0\u673A\u5668\u91CD\u653E\u3002",
		  syncStateUpToDate: "\u5DF2\u4E0E\u8FDC\u7AEF\u5BF9\u9F50",
		  syncStateBehind: "\u843D\u540E {n} \u4E2A\u63D0\u4EA4",
		  syncStateAhead: "\u9886\u5148 {n} \u4E2A\u63D0\u4EA4",
		  syncStateDirty: "{n} \u4E2A\u6587\u4EF6\u5F85\u63D0\u4EA4",
		  syncLastSync: "\u4E0A\u6B21\u540C\u6B65 {at}",
		  syncLastError: "\u4E0A\u6B21\u540C\u6B65\u51FA\u9519",
		  syncRemoteNow: "\u8FDC\u7AEF {remote}",
		  tileSync: "\u540C\u6B65",
		  tileSyncTitle: "\u6362\u673A\u540C\u6B65\u72B6\u6001\uFF1A\u70B9\u8BBE\u7F6E\u5361\u300C\u6362\u673A\u300D\u9875\u67E5\u770B\u4E0E\u64CD\u4F5C",
		  // 环境备份（0.2.0 wave2）：设置卡第五页签
		  tabEnv: "\u73AF\u5883",
		  envLead: "\u628A DSH \u5168\u5BB6\u6876\uFF08\u8BBE\u7F6E/\u63D2\u4EF6\u767B\u8BB0/\u4F1A\u8BDD\u5E93/\u7528\u6237 skills/\u5DE5\u4F5C\u533A\u767B\u8BB0\uFF09\u6253\u5305\u6210\u5355\u4E2A\u52A0\u5BC6\u6587\u4EF6\uFF0C\u968F\u300C\u6362\u673A\u300D\u540C\u6B65\u8D70\uFF1A\u65E7\u673A\u5668\u5907\u4EFD\uFF0C\u65B0\u673A\u5668\u9884\u6F14\u540E\u8FD8\u539F\uFF0C\u53EF\u56DE\u6EDA\u3002",
		  envPassLabel: "\u52A0\u5BC6\u53E3\u4EE4",
		  envPassPlaceholder: "\u22658 \u4F4D\uFF0C\u6C38\u4E0D\u843D\u76D8\uFF1B\u5FD8\u4E86\u6551\u4E0D\u56DE\u5907\u4EFD",
		  envBackupNow: "\u7ACB\u5373\u5907\u4EFD",
		  envBusy: "\u5904\u7406\u4E2D\u2026\uFF08\u6253\u5305+\u52A0\u5BC6\uFF09",
		  envBackupsTitle: "\u5907\u4EFD\uFF08\u4FDD\u7559\u6700\u65B0 3 \u4E2A\uFF09",
		  envNoBackups: "\u8FD8\u6CA1\u6709\u5907\u4EFD\u3002\u586B\u597D\u53E3\u4EE4\u70B9\u300C\u7ACB\u5373\u5907\u4EFD\u300D\u3002",
		  envDry: "\u9884\u6F14",
		  envDrySummary: "\u5C06\u65B0\u5EFA {n1} / \u8986\u76D6 {n2} / \u76F8\u540C {n3}",
		  envApply: "\u786E\u8BA4\u8FD8\u539F",
		  envCancel: "\u53D6\u6D88",
		  envRollback: "\u56DE\u6EDA\u6B64\u8FD8\u539F",
		  envScopeNote: "\u8303\u56F4\uFF1ADSH settings/\u63D2\u4EF6\u767B\u8BB0/\u4F1A\u8BDD\u5E93/\u767B\u8BB0 + ~/.agents/skills + ZCode \u7528\u6237\u5C42\uFF1Bnode_modules/\u7F13\u5B58/\u65E5\u5FD7\u4E0D\u5907\uFF08\u53EF\u91CD\u690D\uFF09\u3002\u51ED\u636E\u7C7B\u6587\u4EF6\u53EA\u5B58\u5728\u4E8E\u52A0\u5BC6\u5305\u5185\uFF1B\u53E3\u4EE4\u6C38\u4E0D\u843D\u76D8\uFF0C\u5FD8\u4E86\u5C31\u6551\u4E0D\u56DE\u3002\u5907\u4EFD\u5305\u968F\u6362\u673A\u540C\u6B65\uFF08\u4FDD\u7559\u6700\u65B0 3 \u4E2A\uFF09\u3002",
		  envSize: "\u5927\u5C0F {n} MB",
		  // 上下文预警（0.26 集成接线）：体检瓦片 / 导航预警角标 / 预警条——依据文本（basis）由
		  // host 半探针给出，界面词只出外壳；建议动作文案与工具侧同一口径
		  tileContext: "\u4E0A\u4E0B\u6587",
		  contextBadgeTitle: "\u4E0A\u4E0B\u6587\u9884\u8B66\uFF1A{level}\u2014\u2014\u70B9\u300C\u6536\u4EF6\u7BB1\u300D\u770B\u4F9D\u636E\u4E0E\u5904\u7F6E",
		  contextLevelOk: "\u6B63\u5E38",
		  contextLevelWarn: "\u9884\u8B66",
		  contextLevelCritical: "\u5371\u6025",
		  contextLevelUnknown: "\u65E0\u6570\u636E",
		  contextStripLead: "\u{1F50D} \u4E0A\u4E0B\u6587\u4F53\u68C0\uFF1A",
		  contextStripLifeboatBtn: "\u{1F6DF} \u6551\u751F\u8247\u62A2\u51FA",
		  contextStripDepositBtn: "\u5BC4\u5B58\u672C\u4F1A\u8BDD",
		  contextStripDepositTitle: "\u628A\u5BC4\u5B58\u6307\u4EE4\u6392\u8FDB\u672C\u4F1A\u8BDD\u961F\u5217\uFF0C\u5C3D\u65E9\u628A\u4EA4\u63A5\u5361\u5BC4\u5B58\u7ED9\u4E0B\u4E00\u68D2\uFF08\u65E2\u6709 send \u901A\u8DEF\uFF09",
		  contextActionLifeboat: "\u5EFA\u8BAE\uFF1A\u6551\u751F\u8247\u62A2\u51FA\uFF08\u4E0D\u7ECF\u6A21\u578B\uFF09",
		  contextActionDeposit: "\u5EFA\u8BAE\uFF1A\u5C3D\u65E9\u4EA4\u63A5\u5BC4\u5B58",
		  // 恢复卡（0.3 旗舰3 救生艇2.0 接线）：决策条随卡呈现可操作恢复步骤；步骤串是服务端数据非指令
		  recoveryCardLead: "\u{1F6DF} \u6062\u590D\u5361\uFF1A",
		  recoveryCardBlocked: "\u53D7\u963B",
		  recoveryCardUnknowns: "\u6570\u636E\u7F3A\u53E3",
		  // 团队与设备签收（0.3-S1 接线）：懒加载 v3/team + v3/devices 真实台账的只读呈现面
		  teamDeviceTitle: "\u{1F9E9} \u56E2\u961F\u4E0E\u8BBE\u5907",
		  teamDeviceToggleAria: "\u5C55\u5F00\u6216\u6536\u8D77\u56E2\u961F worker \u72B6\u6001\u4E0E\u8BBE\u5907\u7B7E\u6536\u9762\uFF08\u53EA\u8BFB\uFF09",
		  teamDeviceBadgeTitle: "\u9700\u4EBA\u4ECB\u5165\u7684 worker \u6570\uFF08Attention/blocked/failed\uFF09",
		  teamDeviceLoading: "\u56E2\u961F\u4E0E\u8BBE\u5907\u72B6\u6001\u8F7D\u5165\u4E2D\u2026\u2026",
		  teamDeviceEmptyNote: "\uFF08worker \u72B6\u6001\u4E0E\u8BBE\u5907\u7B7E\u6536\u5206\u522B\u7ECF v3/team.jsonl\u3001v3/devices.jsonl \u53F0\u8D26\u843D\u8D26\u540E\u5728\u6B64\u5448\u73B0\uFF1B\u672C\u9762\u53EA\u8BFB\uFF09",
		  teamSectionTitle: "\u56E2\u961F worker \u72B6\u6001\u5361\uFF08worker \u81EA\u62A5\u5FEB\u7167\uFF0C\u7FFB\u8BD1\u5C42\u672A\u6838\u5B9E\uFF09",
		  teamFail: "\u56E2\u961F\u72B6\u6001\u4E0D\u53EF\u5F97\uFF1A{error}",
		  teamUrgentLead: "\u6700\u9700\u4EBA\uFF1A",
		  teamNoneNeeded: "\u5F53\u524D\u65E0\u9700\u4EBA\u63A5\u7BA1\u7684 worker\uFF08ready {n} \u4E2A\uFF09",
		  teamNoneActionable: "\u672C\u56E2\u961F\u65E0\u9700\u4EBA\u9879\uFF08ready \u5DF2\u6298\u53E0\u4E3A\u8BA1\u6570\uFF09",
		  teamReadyFold: "\u5C31\u7EEA {n}",
		  teamReadyFoldTitle: "ready worker \u6298\u53E0\u8BA1\u6570\uFF08\u4E0D\u5C55\u5F00\u660E\u7EC6\uFF09",
		  teamQuestion: "\u95EE\u9898",
		  deviceSectionTitle: "\u8BBE\u5907\u7B7E\u6536\u72B6\u6001",
		  deviceViewLabel: "\u8BBE\u5907\u89C6\u89D2",
		  deviceFail: "\u8BBE\u5907\u7B7E\u6536\u9762\u4E0D\u53EF\u5F97\uFF1A{error}",
		  deviceEmpty: "\u8BBE\u5907\u7B7E\u6536\u9762\u4E3A\u7A7A\uFF08\u5982\u5B9E\u7A7A\u6001\uFF09",
		  deviceNeedsMe: "\u9700\u8981\u6211\u63A5 {n} \u5F20",
		  deviceMine: "\u6211\u5DF2\u63A5 {n} \u5F20",
		  deviceArchived: "\u5DF2\u5F52\u6863 {n}",
		  deviceStale: "\u5DF2\u5931\u6548 {n}",
		  deviceOther: "\u4ED6\u8BBE\u5907\u6301\u6709 {n} \u5F20\uFF08\u4E0D\u9690\u85CF\uFF09",
		  // 延续回执（0.26 集成接线）：历史块按 extras.receipt.for 显标，不新增页签
		  receiptContinued: "\u5DF2\u5EF6\u7EED",
		  receiptContinuedTitle: "\u672C\u5361\u5DF2\u88AB\u53D6\u4EF6\u5EF6\u7EED\uFF1A\u5B58\u5728\u4E00\u6761\u6307\u5411\u5B83\u7684\u5EF6\u7EED\u56DE\u6267\u5361\uFF08\u8D26\u672C\u8BB0 continued\uFF09",
		  receiptForBadge: "\u5EF6\u7EED\u56DE\u6267",
		  receiptForTitle: "\u8FD9\u662F\u6E90\u5361 {id} \u7684\u5EF6\u7EED\u56DE\u6267\uFF08\u53D6\u4EF6\u5373\u56DE\u6267\uFF1A\u56DB\u6001\u8BC1\u636E\u968F\u5361\uFF09",
		  // ── 0.26 扩展波接线：收件箱 triage（置顶/含正文/恢复）──
		  pinBadge: "\u7F6E\u9876",
		  pinBadgeTitle: "\u5DF2\u7F6E\u9876\uFF1A\u6536\u4EF6\u7BB1\u5217\u8868\u7F6E\u9876\u5C55\u793A\uFF1B\u5361\u88AB\u53D6\u4EF6\u6216\u5F03\u7F6E\u540E\u7F6E\u9876\u81EA\u52A8\u5931\u6548\uFF08\u4E0D\u62A5\u9519\uFF09",
		  pinBtn: "\u7F6E\u9876",
		  pinBtnTitle: "\u7F6E\u9876\u8FD9\u5F20\u5361\uFF08\u6536\u4EF6\u7BB1\u5217\u8868\u7F6E\u9876\u5C55\u793A\uFF0C\u672C\u673A\u89C6\u56FE\u4E0D\u5F71\u54CD\u5176\u4ED6\u673A\u5668\uFF09",
		  unpinBtn: "\u53D6\u6D88\u7F6E\u9876",
		  unpinBtnTitle: "\u53D6\u6D88\u8FD9\u5F20\u5361\u7684\u7F6E\u9876",
		  pinBusyBtn: "\u5904\u7406\u4E2D\u2026",
		  pinnedNotice: "\u5DF2\u7F6E\u9876\uFF1A{id}",
		  unpinnedNotice: "\u5DF2\u53D6\u6D88\u7F6E\u9876\uFF1A{id}",
		  includeBodyChip: "\u542B\u6B63\u6587",
		  includeBodyAria: "\u641C\u7D22\u8303\u56F4\u542B\u5361\u6B63\u6587\uFF08\u9010\u5361\u8BFB\u5168\u6587\u5339\u914D\uFF0C\u7A0D\u6162\uFF09",
		  includeBodyTitle: "\u52FE\u9009\u540E\u9010\u5361\u8BFB .md \u5168\u6587\u5339\u914D\u5E76\u7ED9\u547D\u4E2D\u884C\u6458\u8981\uFF08\u51E0\u5341\u6BEB\u79D2\u7EA7\u7EBF\u6027\u626B\uFF0C\u4E0D\u5EFA\u7D22\u5F15\uFF09",
		  bodyHitLabel: "\u6B63\u6587\u547D\u4E2D",
		  bodySearchFail: "\u6B63\u6587\u641C\u7D22\u5931\u8D25\uFF1A{error}",
		  restoreBtn: "\u6062\u590D",
		  restoreBtnTitle: "\u628A\u8FD9\u5F20\u5DF2\u5F03\u7F6E/\u5DF2\u5F52\u6863\u5361\u642C\u56DE\u6536\u4EF6\u7BB1 pending/\uFF08\u5F03\u7F6E\u7684\u9006\u64CD\u4F5C\uFF1Bpending \u6709\u540C\u540D\u6D3B\u5361\u65F6\u62D2\u7EDD\u8986\u76D6\uFF09",
		  restoringBtn: "\u6062\u590D\u4E2D\u2026",
		  restoredNotice: "\u5DF2\u6062\u590D\u5230\u6536\u4EF6\u7BB1\uFF1A{id}\uFF08{n} \u4EFD\u968F\u5361\u6587\u4EF6\uFF09",
		  // ── 0.26 扩展波接线：总线体检（doctor）──
		  doctorTile: "\u4F53\u68C0",
		  doctorTileTitle: "\u603B\u7EBF\u4F53\u68C0\u53D1\u73B0 {n} \u6761\uFF1Aerror\xD7{e} \xB7 warn\xD7{w} \xB7 info\xD7{i}\u2014\u2014\u6536\u4EF6\u7BB1\u89C6\u56FE\u770B\u660E\u7EC6",
		  doctorTitle: "\u603B\u7EBF\u4F53\u68C0",
		  doctorBadgeTitle: "\u53D1\u73B0\u6309\u4E25\u91CD\u5EA6\u5206\u7EA7\uFF1Aerror=\u53D6\u4EF6\u5FC5\u53D7\u5F71\u54CD\uFF1Bwarn=\u771F\u5B9E\u7F3A\u9677\u4E0D\u963B\u65AD\u53D6\u4EF6\uFF1Binfo=\u9884\u671F\u6EDA\u52A8\u7684\u5BA1\u8BA1\u6B8B\u7559",
		  doctorSevError: "\u9519\u8BEF",
		  doctorSevWarn: "\u8B66\u544A",
		  doctorSevInfo: "\u63D0\u793A",
		  doctorScanned: "\u626B\u63CF\u8986\u76D6\uFF1Apending \u5361 {p} \u5F20 \xB7 archived \u5361 {a} \u5F20 \xB7 \u4FA7\u8F66 pending {ps} + archived {as}",
		  doctorNotes: "\u964D\u7EA7\u9644\u6CE8",
		  doctorIssueAria: "\u603B\u7EBF\u4F53\u68C0\u53D1\u73B0\u6E05\u5355",
		  // ── 0.26 扩展波接线：升级保险快照旁证（snapshot）──
		  autoSnapshotLine: "\u5347\u7EA7\u4FDD\u9669\uFF1A{detail}",
		  autoSnapshotTitle: "\u63D2\u4EF6\u542F\u52A8\u65F6\u81EA\u52A8\u6838\u5BF9\u5BBF\u4E3B\u7248\u672C\u2014\u2014\u7248\u672C\u53D8\u5316\u4E14\u6709\u53E3\u4EE4\u65F6\u81EA\u52A8\u6253\u52A0\u5BC6\u5FEB\u7167\uFF08\u53EA\u7559\u6700\u8FD1\u4E00\u4EFD\uFF0C\u624B\u52A8\u5907\u4EFD\u4E0D\u52A8\uFF09",
		  // ── 0.26 第三波接线：接力总账（ledger，GET state?ledger=1 懒加载块）──
		  ledgerTitle: "\u63A5\u529B\u603B\u8D26",
		  ledgerToggleAria: "\u5C55\u5F00\u63A5\u529B\u603B\u8D26\uFF1A\u94FE/\u50F5\u5C38/\u95ED\u96C6\u8BA1\u6570\u4E09\u6E90\u7FFB\u8D26\uFF08\u53EA\u8BFB\uFF0C\u4E0D\u8BC4\u5206\uFF09",
		  ledgerBadgeTitle: "relay \u53D6\u4EF6\u8BB0\u5F55 \xD7 lifecycle \u8D26\u672C \xD7 pending/archived \u5361\u9762\u4E09\u6E90\u7FFB\u8D26\uFF1B\u53EA\u8BFB\u4E0D\u8BC4\u5206",
		  ledgerLoading: "\u7FFB\u8D26\u4E2D\u2026",
		  ledgerEmpty: "\u8D26\u672C\u8FD8\u662F\u7A7A\u7684\u2014\u2014\u8FD8\u6CA1\u6709\u4EFB\u4F55\u63A5\u529B\u53D1\u751F\uFF08relay \u65E0\u8BB0\u5F55\u3001lifecycle \u65E0\u4E8B\u4EF6\u3001pending/archived \u65E0\u5361\uFF09\u3002",
		  ledgerLoadFail: "\u603B\u8D26\u8BFB\u53D6\u5931\u8D25\uFF1A{error}",
		  ledgerCountLine: "{x} continued / {y} abandoned / {z} zombie\uFF08\u603B\u68D2 n={n}\uFF09",
		  ledgerCountsLifeboat: "\uFF1B\u5176\u4E2D\u6551\u751F\u8247\u62A2\u51FA {m} \u5F20",
		  ledgerCountsTitle: "\u95ED\u96C6\u8BA1\u6570\uFF08\u539F\u6837\uFF0C\u4E0D\u8BC4\u5EF6\u7EED\u7387\uFF09",
		  ledgerZombiesTitle: "\u50F5\u5C38\u5728\u518C\uFF08{n}\uFF09",
		  ledgerZombieTitle: "\u53D6\u4EF6\u8BB0\u5F55\u5728\u6848\u800C\u5361\u4ECD\u5728 pending/\uFF08\u672A\u6D88\u8D39\u5373\u5F03\u7684\u5B9E\u6D4B\u8BC1\u636E\uFF09",
		  ledgerLifeboatBadge: "\u6551\u751F\u8247\u62A2\u51FA",
		  ledgerLifeboatTitle: "\u6551\u751F\u8247\u62A2\u51FA\u76EE\u6807\u5361\uFF1A\u751F\u6765\u5728\u518C\uFF0C\u6210\u56E0\u4E0E\u666E\u901A\u50F5\u5C38\u4E0D\u540C\uFF0C\u4E0D\u6DF7\u5165\u666E\u901A\u50F5\u5C38\u53E3\u5F84",
		  ledgerChainsTitle: "\u63A5\u529B\u94FE\uFF08{n}\uFF09",
		  ledgerChainlessNote: "\u53E6\u6709 {n} \u5F20\u65E0\u94FE\u68D2\uFF1A\u4ECE\u672A\u63A5\u68D2\u4E5F\u4E0D\u88AB\u63A5\u68D2\u7684\u5B64\u7ACB\u5728\u518C\u5361\uFF0C\u4E0D\u5360\u94FE\u5C4F\u53EA\u8FDB\u8BA1\u6570",
		  ledgerCycleBadge: "\u6210\u73AF",
		  ledgerCycleTitle: "supersedes \u6210\u73AF\uFF08\u73AF\u4E0A id\uFF1A{ids}\uFF09\u2014\u2014\u8D26\u4E0D\u65AD\u53EA\u6807\u6CE8",
		  ledgerForkBadge: "\u5206\u53C9",
		  ledgerForkTitle: "{n} \u5F20\u5361\u63A5\u66FF\u540C\u4E00\u7236\u68D2\uFF1A{ids}\u2014\u2014\u8D26\u4E0D\u65AD\u53EA\u6807\u6CE8",
		  ledgerBrokenBadge: "\u65AD\u94FE\u2192{id}",
		  ledgerBrokenTitle: "supersedes \u6307\u5411\u5728\u518C\u4E0D\u5B58\u5728\u7684 {id}\u2014\u2014\u8D26\u4E0D\u65AD\u53EA\u6807\u6CE8",
		  ledgerReceiptBadge: "\u56DE\u6267",
		  ledgerReceiptTitle: "\u5EF6\u7EED\u56DE\u6267\u5361\uFF1A\u6307\u5411\u6E90\u5361 {id}\uFF08\u53D6\u4EF6\u5373\u56DE\u6267\uFF09",
		  ledgerUnjoinedTitle: "\u5BF9\u4E0D\u9F50\u5355\u5217\uFF08{n}\uFF09\u2014\u2014\u5982\u5B9E\u5217\u51FA\uFF0C\u4E0D\u786C\u5F52\u8D26",
		  // ── 0.26 第三波接线：定向投递三桶分组（directed/sendto）──
		  mineBadge: "\u70B9\u540D\u7ED9\u6211",
		  mineBadgeTitle: "to=machine:{name}\uFF1A\u70B9\u540D\u672C\u673A\uFF08\u672C\u673A\u540D {name}\uFF0Cmachine.json \u767B\u8BB0\uFF1B\u4E24\u673A\u540C\u540D\u4F1A\u4E92\u6536\uFF0C\u624B\u5DE5\u6539\u540D\u53EF\u89E3\uFF09",
		  othersBadge: "\u522B\u673A\u70B9\u540D",
		  othersBadgeTitle: "to=machine:{name}\uFF1A\u70B9\u540D\u522B\u673A\uFF0C\u672C\u673A\u4E0D\u5192\u9886\uFF1B\u5361\u5DF2\u968F\u540C\u6B65\u6295\u9012\uFF0C\u5361\u9762 to \u53EF\u67E5",
		  mineChip: "\u70B9\u540D\u7ED9\u6211",
		  mineChipAria: "\u53EA\u770B\u70B9\u540D\u672C\u673A\u7684\u5F85\u53D6\u4EF6\u5361\uFF08to=machine:\u672C\u673A\u540D\uFF09",
		  mineChipTitle: "\u672C\u673A\u540D {name}\uFF08\u8BFB ~/.handoff/machine.json\uFF0C\u7F3A\u5E2D\u6309\u672C\u673A hostname\uFF09",
		  // ── 0.26 第三波接线：会话浏览器「运行中」筛选（需求缺口 hkkz9522#61 + context#266）──
		  runChip: "\u8FD0\u884C\u4E2D",
		  runChipAria: "\u53EA\u770B\u6709\u8FD0\u884C\u8BC1\u636E\u7684\u5916\u90E8\u4F1A\u8BDD",
		  runChipTitle: "\u5224\u5B9A\u53E3\u5F84\uFF1A\u672C\u673A\u5B58\u5728\u5B58\u6D3B\u7684\u63A5\u7BA1\u4F1A\u8BDD\u627F\u63A5\u5B83\uFF08\u5BBF\u4E3B\u4F1A\u8BDD\u5E93\u5728\u573A \xD7 relay \u6EAF\u6E90\uFF09\uFF1B\u5916\u90E8\u5BB6\u539F\u751F\u4FA7\u662F\u5426\u5728\u8DD1\u4E0D\u53EF\u77E5\uFF0C\u65E0\u8BC1\u636E\u7684\u4F1A\u8BDD\u4E0D\u4F5C\u65AD\u8A00",
		  runChipUnknownTitle: "\u8FD0\u884C\u72B6\u6001\u4E0D\u53EF\u77E5\uFF1A\u5BBF\u4E3B\u4F1A\u8BDD\u9762\u7F3A\u5E2D\uFF08\u65E7\u5BBF\u4E3B\u6216\u670D\u52A1\u672A\u6302\u8F7D\uFF09\uFF0C\u65E0\u4ECE\u5224\u5B9A",
		  runBadgeTitle: "\u6709\u8FD0\u884C\u8BC1\u636E\uFF1A\u672C\u673A\u63A5\u7BA1\u5B83\u7684\u4F1A\u8BDD\u4ECD\u5B58\u6D3B\uFF1B\u5916\u90E8\u5BB6\u539F\u751F\u4FA7\u662F\u5426\u5728\u8DD1\u4E0D\u53EF\u77E5",
		  runEmpty: "\u6CA1\u6709\u53EF\u5224\u5B9A\u7684\u8FD0\u884C\u4E2D\u4F1A\u8BDD\u2014\u2014\u53EA\u6709\u300C\u88AB\u672C\u673A\u63A5\u7BA1\u4E14\u63A5\u7BA1\u4F1A\u8BDD\u4ECD\u5B58\u6D3B\u300D\u7684\u6709\u8BC1\u636E\uFF0C\u5176\u4F59\u4F1A\u8BDD\u7684\u539F\u751F\u8FD0\u884C\u72B6\u6001\u4E0D\u53EF\u77E5",
		  // ── 0.26 第三波接线：接管预检（preflight，接管按钮前置闸）──
		  preflightBusy: "\u9884\u68C0\u4E2D\u2026",
		  preflightDeclineBanner: "\u26D4 \u5EFA\u8BAE\u653E\u5F03\u63A5\u7BA1\uFF1A{basis}",
		  preflightWoundedBanner: "\u26A0 \u5E26\u4F24\u63A5\u7BA1\uFF1A{n} \u5904\u4F24\u2014\u2014\u9010\u6761\u786E\u8BA4\u540E\u653E\u884C",
		  preflightWoundAria: "\u63A5\u7BA1\u9884\u68C0\u53D1\u73B0\u6E05\u5355",
		  preflightProceedBtn: "\u4ECD\u8981\u63A5\u7BA1",
		  preflightReadyNote: "\u9884\u68C0\u901A\u8FC7\uFF08\u9644\u6CE8\uFF09\uFF1A{basis}",
		  preflightFailNote: "\u9884\u68C0\u4E0D\u53EF\u7528\uFF08{error}\uFF09\uFF0C\u6309 fail-open \u7EAA\u5F8B\u653E\u884C",
		  // ── 0.27 支柱①：可审查现场包（预览-确认 / 机器锚点 / 回读 / 接力跳转）──
		  hpHint: "\u516D\u6BB5\u8349\u7A3F\u4ECE\u4F1A\u8BDD\u4E8B\u4EF6\u6D41\u786E\u5B9A\u6027\u751F\u6210\uFF08\u4E0D\u7ECF\u6A21\u578B\u6539\u5199\uFF09\u3002\u53EF\u9010\u6BB5\u7F16\u8F91\uFF1B\u53D6\u6D88\u4E0D\u52A8\u72B6\u6001\uFF0C\u786E\u8BA4\u624D\u5BC4\u5B58\u3002",
		  previewTitle: "\u4EA4\u63A5\u9884\u89C8 \xB7 \u516D\u6BB5\u786E\u8BA4",
		  previewCancel: "\u53D6\u6D88",
		  previewCancelTitle: "\u5173\u95ED\u9884\u89C8\uFF0C\u4E0D\u5BC4\u5B58\u3001\u4E0D\u6539\u52A8\u4EFB\u4F55\u72B6\u6001",
		  previewConfirm: "\u786E\u8BA4\u5BC4\u5B58",
		  previewConfirmTitle: "\u628A\u5F53\u524D\u516D\u6BB5\u4F5C\u4E3A\u4EA4\u63A5\u5361\u5BC4\u5B58\u8FDB\u6536\u4EF6\u7BB1",
		  previewBusy: "\u5BC4\u5B58\u4E2D\u2026",
		  previewFieldGoal: "\u2460 \u76EE\u6807\uFF08goal\uFF09",
		  previewFieldFiles: "\u2461 \u6D89\u53CA\u6587\u4EF6\uFF08files\uFF09",
		  previewFieldDone: "\u2462 \u505A\u5230\u54EA\uFF08done\uFF09",
		  previewFieldRemaining: "\u2463 \u8FD8\u5DEE\u4EC0\u4E48\uFF08remaining\uFF09",
		  previewFieldStopped: "\u2464 \u505C\u5728\u54EA\uFF08stopped\uFF09",
		  previewFieldWarnings: "\u2465 \u8BFB\u8005\u8B66\u544A\uFF08warnings\uFF09",
		  anchorTitle: "\u673A\u5668\u951A\u70B9\uFF08\u503C\u7EA7\u4FDD\u771F\uFF0C\u975E\u6A21\u578B\u6539\u5199\uFF09",
		  anchorHead: "\u63D0\u4EA4 HEAD",
		  anchorBranch: "\u5206\u652F",
		  anchorDirty: "\u672A\u63D0\u4EA4\u6587\u4EF6",
		  anchorLastCmd: "\u6700\u540E\u4E00\u6761\u547D\u4EE4",
		  anchorLastOut: "\u8F93\u51FA\u6458\u8981",
		  anchorNone: "\uFF08\u65E0\uFF09",
		  anchorCard: "\u951A\u70B9\u5361",
		  relayJumpTitle: "\u63A5\u529B\u4E92\u8DF3",
		  relayFrom: "\u63A5\u529B\u81EA",
		  relayFromTitle: "\u8DF3\u5230\u8FD9\u5F20\u5361\u7684\u6765\u6E90\uFF08\u7236\uFF09\u5361\uFF1A{id}",
		  relayTo: "\u5DF2\u4EA4\u63A5\u7ED9",
		  relayToTitle: "\u8DF3\u5230\u8FD9\u5F20\u5361\u5EF6\u7EED\u51FA\u7684\uFF08\u5B50\uFF09\u5361\uFF1A{id}",
		  relayCardJump: "\u67E5\u770B\u6574\u5361",
		  relayCardTitle: "\u56DE\u67E5\u6574\u5361\uFF08query \u7F6E\u4E3A\u5361 id\uFF09\uFF1A{id}",
		  relayBadLink: "\u574F\u94FE\uFF1A\u76EE\u6807\u5361 {id} \u4E0D\u5728\u8D26\u672C\uFF0C\u5DF2\u505C\u7528",
		  relayCycleStop: "\u6210\u73AF\uFF0C\u5DF2\u505C\uFF08\u8D26\u4E0D\u65AD\uFF0C\u73AF\u4E0D\u62C6\uFF09",
		  relayDisabled: "\u5DF2\u505C\u7528",
		  // ── 0.27 支柱②功能5：失败原因码人话文案（键名带 failcode_ 前缀；code 闭集见 src/tools.ts FAIL_CODES）──
		  failcode_UNKNOWN: "\u5931\u8D25\u539F\u56E0\u672A\u5F52\u7C7B\uFF1A\u4E0B\u9762\u9644\u539F\u59CB\u9519\u8BEF\u4FE1\u606F\u2014\u2014\u53EF\u636E\u6B64\u6392\u67E5\uFF1B\u53CD\u590D\u51FA\u73B0\u8BF7\u5E26\u6B64\u4FE1\u606F\u53CD\u9988",
		  failcode_SECRET_GATE: "\u5BC6\u94A5\u95F8\u62E6\u622A\uFF1A\u5361\u7247\u5185\u5BB9\u7591\u4F3C\u542B\u5BC6\u94A5\uFF0C\u5DF2\u62D2\u7EDD\u5BC4\u5B58\u2014\u2014redact \u540E\u91CD\u8BD5\uFF1B\u786E\u8981\u5E26\u5BC6\u5BC4\u5B58\u4F20 allowSecrets: true\uFF08\u65C1\u8DEF\u7559\u75D5\uFF09",
		  failcode_NO_COMPACTABLE_RANGE: "\u6CA1\u6709\u53EF\u4EA4\u63A5\u7684\u5185\u5BB9\uFF1A\u516D\u6BB5\u5168\u662F\u515C\u5E95\u5360\u4F4D\u4E14\u5747\u672A\u624B\u5199\uFF08\u4E8B\u4EF6\u6D41\u65E0\u53EF\u538B\u7F29\u8303\u56F4\uFF09\u2014\u2014\u8BF7\u4EB2\u624B\u84B8\u998F\u516D\u6BB5\u540E\u91CD\u8BD5\uFF0C\u6216\u4F20 confirmSkeleton: true \u5BC4\u5B58\u7A7A\u58F3\u5361",
		  failcode_PATCH_TOO_LARGE: "\u672A\u63D0\u4EA4\u6539\u52A8\u8FC7\u5927\uFF1A\u8865\u4E01\u672A\u80FD\u968F\u5361\u643A\u5E26\uFF08\u8D85\u9650\u4E14\u81EA\u91C7\u5931\u8D25\uFF09\u2014\u2014\u8BF7\u5148 commit/push \u643A\u5E26\uFF0C\u6216\u7F29\u5C0F\u6539\u52A8\u9762\u540E\u91CD\u8BD5",
		  failcode_SIGNATURE_MISMATCH: "\u4FE1\u5C01\u9A8C\u7B7E\u5931\u8D25\uFF1A\u53D6\u5230\u7684\u5361\u4E0E\u5199\u4FA7\u7B7E\u540D\u4E0D\u7B26\u2014\u2014\u53EF\u80FD\u88AB\u8D8A\u6743\u6539\u5199\u6216\u4F20\u8F93\u635F\u574F\uFF0C\u5173\u952E\u9648\u8FF0\u8BF7\u5148\u5BF9 git \u5F53\u9762\u6838\u5B9E",
		  failcode_GIT_CONFLICT: "\u6362\u673A\u540C\u6B65\u5408\u5E76\u51B2\u7A81\uFF1A\u4E24\u4FA7\u90FD\u6539\u8FC7\u540C\u4E00\u6279\u6587\u4EF6\uFF0C\u5DF2\u4E2D\u6B62\u5408\u5E76\u3001\u672C\u5730\u6587\u4EF6\u539F\u6837\u4FDD\u7559\u2014\u2014\u786E\u8BA4\u8981\u4FDD\u7559\u7684\u7248\u672C\u540E\u91CD\u65B0\u5BC4\u5B58\uFF0C\u6216\u6362\u4E00\u4E2A\u5168\u65B0\u4ED3\u5E93\u5730\u5740",
		  failcode_GIT_TIMEOUT: "git \u64CD\u4F5C\u8D85\u65F6\uFF1A\u7F51\u7EDC\u4E0D\u53EF\u8FBE\u6216\u51ED\u636E\u4EA4\u4E92\u88AB\u7981\u2014\u2014\u68C0\u67E5\u7F51\u7EDC\u4E0E\u51ED\u636E\u914D\u7F6E\u540E\u91CD\u8BD5",
		  failcode_GIT_ERROR: "git \u547D\u4EE4\u5931\u8D25\uFF1A\u8BE6\u60C5\u89C1\u539F\u59CB\u9519\u8BEF\u2014\u2014\u591A\u4E3A\u8FDC\u7AEF\u4E0D\u53EF\u8FBE\u6216\u6743\u9650\u95EE\u9898",
		  failcode_GIT_DRIFT: "git \u6838\u9A8C\u4E0D\u7B26\uFF1A\u53D6\u4EF6\u73B0\u573A\u4E0E\u5361\u7247\u5FEB\u7167\u4E0D\u4E00\u81F4\uFF08\u4ED3\u5E93\u5DF2\u524D\u8FDB\uFF09\u2014\u2014\u4EE5\u5F53\u524D\u4ED3\u5E93\u4E3A\u51C6\u9010\u6761\u6838\u5B9E\u5361\u7247\u9648\u8FF0",
		  failcode_SYNC_NOT_CONFIGURED: "\u6362\u673A\u540C\u6B65\u672A\u542F\u7528\uFF1A\u5148\u5728\u8BBE\u7F6E\u5361\u300C\u6362\u673A\u300D\u9875\u586B\u4ED3\u5E93\u5730\u5740\u5E76\u542F\u7528",
		  failcode_REMOTE_URL_INVALID: "\u4ED3\u5E93\u5730\u5740\u4E0D\u5408\u6CD5\uFF1A\u9700 https / ssh / git \u534F\u8BAE\u6216\u672C\u5730\u88F8\u4ED3\u5E93\u8DEF\u5F84",
		  failcode_REMOTE_CREDENTIALS_REJECTED: "\u4ED3\u5E93\u5730\u5740\u4E0D\u5F97\u5185\u5D4C\u51ED\u636E\uFF08user:pass@ \u5F62\u6001\uFF09\u2014\u2014\u51ED\u636E\u4EA4\u7ED9\u7CFB\u7EDF git\uFF08credential helper / ssh key\uFF09",
		  failcode_PASSPHRASE_INVALID: "\u53E3\u4EE4\u4E0D\u5408\u6CD5\u6216\u4E0D\u5BF9\uFF1A\u5907\u4EFD\u53E3\u4EE4\u81F3\u5C11 8 \u4F4D\uFF1B\u89E3\u5BC6\u5931\u8D25\u5373\u53E3\u4EE4\u4E0D\u5BF9\uFF08\u5185\u5BB9\u672A\u6CC4\u9732\uFF09\u2014\u2014\u53E3\u4EE4\u6C38\u4E0D\u843D\u76D8",
		  failcode_BACKUP_NOT_FOUND: "\u627E\u4E0D\u5230\u6709\u6548\u7684\u73AF\u5883\u5907\u4EFD\uFF1A\u5148 handoff_env action=backup \u751F\u6210 .dshenv \u52A0\u5BC6\u5305\uFF0C\u6216\u6838\u5BF9 file \u53C2\u6570",
		  failcode_CONFIRM_REQUIRED: "\u8FD9\u662F\u8986\u76D6\u6027\u52A8\u4F5C\uFF1A\u5148 dry \u9884\u6F14\u6838\u5BF9 diff\uFF0C\u786E\u8BA4\u540E\u5E26 confirm: true \u518D\u6267\u884C",
		  failcode_ID_MISSING: "\u7F3A\u5C11\u6807\u8BC6\uFF1A\u8BF7\u5E26\u4E0A\u8981\u64CD\u4F5C\u7684\u7F16\u53F7 / \u5F15\u7528 / \u4F1A\u8BDD id",
		  failcode_ID_INVALID: "\u6807\u8BC6\u4E0D\u5408\u6CD5\uFF1Aid \u53EA\u63A5\u53D7 ho-<\u5C0F\u5199\u5B57\u6BCD\u6216\u6570\u5B57>-<4\u4F4D> \u5F62\u6001\uFF0C\u8DEF\u5F84\u7A7F\u8D8A\u4E0E\u8D85\u957F\u4E00\u5F8B\u62D2\u6536",
		  failcode_CARD_NOT_FOUND: "\u6536\u4EF6\u7BB1\u65E0\u6B64\u5361\uFF1A\u53EF\u80FD\u5DF2\u88AB\u53D6\u4EF6\uFF08\u6D88\u8D39\u5373\u5F03\uFF09\u6216\u4ECE\u672A\u5B58\u5728\u2014\u2014\u7528 action=list \u67E5\u770B\u5F85\u53D6\u4EF6",
		  failcode_CARD_TOO_LARGE: "\u5361\u7247\u8D85\u8FC7\u5C3A\u5BF8\u4E0A\u9650\uFF1A\u62D2\u8F7D\uFF08\u5361\u7247\u4FDD\u7559\u5728\u6536\u4EF6\u7BB1\uFF09\u2014\u2014\u8BF7\u5BC4\u5B58\u65B9\u62C6\u5206\u6216\u7CBE\u7B80\u540E\u91CD\u5BC4",
		  failcode_PICKUP_CONFLICT: "\u8FD9\u5F20\u5361\u6B63\u5728\u88AB\u53E6\u4E00\u4E2A\u8FDB\u7A0B\u53D6\u4EF6\uFF1A\u7A0D\u540E\u91CD\u8BD5\uFF08\u5E76\u53D1\u4FDD\u62A4\uFF0C\u5361\u4E0D\u4F1A\u91CD\u590D\u6D88\u8D39\uFF09",
		  failcode_CARD_UNREADABLE: "\u5361\u7247\u65E0\u6CD5\u6E32\u67D3\uFF1A\u53D6\u4EF6\u88AB\u62D2\u7EDD\u3001\u5361\u7247\u4FDD\u7559\u5728\u6536\u4EF6\u7BB1\u2014\u2014\u8BF7\u5BC4\u5B58\u65B9\u4FEE\u6B63\u5361\u9762\u540E\u91CD\u5BC4",
		  failcode_NAME_CONFLICT: "\u76EE\u6807\u4F4D\u7F6E\u5DF2\u6709\u540C\u540D\u6587\u4EF6\uFF0C\u62D2\u7EDD\u8986\u76D6\uFF1A\u5148\u5904\u7406\u540C\u540D\u51B2\u7A81\u518D\u64CD\u4F5C",
		  failcode_ACTION_UNKNOWN: "\u672A\u77E5\u52A8\u4F5C\u540D\uFF1A\u8BF7\u6309\u5DE5\u5177\u8BF4\u660E\u7ED9\u53D7\u652F\u6301\u7684 action / mode",
		  failcode_CONTEXT_RANGE_INVALID: "\u56DE\u8BFB\u6761\u6570\u4E0D\u5408\u6CD5\uFF1A\u5FC5\u987B\u662F\u6B63\u6574\u6570\u4E14\u4E0D\u8D85\u8FC7\u5355\u6B21\u4E0A\u9650 50\u2014\u2014\u8BF7\u7F29\u5C0F\u8303\u56F4\u5206\u6B21\u8BFB",
		  failcode_CONTEXT_OUT_OF_RANGE: "\u56DE\u8BFB\u8D8A\u754C\uFF1A\u8BF7\u6C42\u6761\u6570\u8D85\u8FC7\u6E90\u4F1A\u8BDD\u73B0\u6709\u4E8B\u4EF6\u6570\u2014\u2014\u8BF7\u51CF\u5C0F\u6761\u6570",
		  failcode_CONTEXT_POINTER_STALE: "\u5361\u5185\u6307\u9488\u5931\u914D\uFF1A\u6E90\u4F1A\u8BDD\u4E8B\u4EF6\u6570\u5C11\u4E8E\u5BC4\u5B58\u65F6\u523B\uFF08\u4F1A\u8BDD\u53EF\u80FD\u5DF2\u538B\u7F29/\u622A\u65AD\uFF09\u2014\u2014\u539F\u6587\u4E0D\u53EF\u56DE\u8BFB\uFF0C\u4E5F\u4E0D\u7F16\u539F\u6587",
		  failcode_SESSION_UNAVAILABLE: "\u6E90\u4F1A\u8BDD\u4E8B\u4EF6\u6D41\u4E0D\u53EF\u8BFB\uFF1A\u4F1A\u8BDD\u7F3A\u5E2D\u6216\u5DF2\u5173\u95ED\u2014\u2014\u56DE\u8BFB\u5931\u8D25\uFF0C\u5361\u5185\u6307\u9488\u4FDD\u6301\u4E0D\u53D8",
		  failcode_SESSION_NOT_FOUND: "\u4F1A\u8BDD\u4E0D\u5728\u573A\uFF1A\u76EE\u6807\u4F1A\u8BDD\u4E0D\u5B58\u5728\u6216\u5DF2\u5173\u95ED\u2014\u2014\u672C\u52A8\u4F5C\u9700\u8981\u6D3B\u7684\u76EE\u6807",
		  failcode_CONTROLLER_UNAVAILABLE: "\u5BBF\u4E3B\u7F3A\u4F1A\u8BDD\u63A7\u5236\u5668\uFF1A\u4E00\u952E\u63A5\u7BA1/\u4EA4\u63A5\u4E0D\u53EF\u7528\u2014\u2014\u5DF2\u9000\u56DE\u590D\u5236\u6307\u4EE4\u8DEF\u5F84\uFF0C\u7C98\u8FDB\u8F93\u5165\u6846\u6548\u679C\u76F8\u540C",
		  failcode_PROVIDER_DISABLED: "\u76EE\u6807\u5BB6\u5DF2\u505C\u7528\uFF1A\u5728\u8BBE\u7F6E\u5361\u652F\u6301\u77E9\u9635\u91CC\u91CD\u65B0\u542F\u7528\u540E\u518D\u63A5\u7BA1",
		  failcode_PROVIDER_UNSUPPORTED: "\u672C\u673A\u4E0D\u652F\u6301\u8BE5\u8BFB\u53D6\u5668\uFF1A\u89C1\u8BBE\u7F6E\u5361\u652F\u6301\u77E9\u9635\u7684\u300C\u4E0D\u53EF\u7528\u300D\u884C",
		  failcode_PROVIDER_UNKNOWN: "\u672A\u77E5\u6765\u6E90\u5BB6\uFF1A\u8BF7\u7ED9\u652F\u6301\u77E9\u9635\u91CC\u5217\u51FA\u7684\u5BB6\uFF08provider\uFF09\u540D",
		  failcode_TOKEN_METER_UNAVAILABLE: "\u5B98\u65B9\u4EE3\u4EF7\u6295\u5F71\u4E0D\u53EF\u7528\uFF1AtokenMeter \u7F3A\u5E2D\u6216\u8BE5\u4F1A\u8BDD\u65E0\u6295\u5F71\u6570\u636E\u2014\u2014\u9884\u8B66\u53EA\u6309\u4E8B\u4EF6\u6D41\u53E3\u5F84\u51FA\uFF0C\u4E0D\u5F71\u54CD\u5BC4\u5B58",
		  // ── 0.3 旗舰2 F2a 回灌两码（闭集见 src/tools.ts FAIL_CODES，纯函数面 src/reply.ts）──
		  failcode_REPLY_STOPPED: "\u76EE\u6807\u4F1A\u8BDD\u5DF2\u88AB\u505C\u6B62\uFF08\u7528\u6237\u624B\u52A8\u505C\u6B62\u4F18\u5148\uFF09\uFF1A\u56DE\u704C\u6682\u7F13\u2014\u2014\u8FD9\u662F\u8BDA\u5B9E\u95F8\u4E0D\u662F\u6545\u969C\uFF1B\u786E\u8BA4\u8981\u6253\u65AD\u8BF7\u5E26 confirm: true \u663E\u5F0F\u91CD\u8BD5\uFF0C\u6216\u5148\u6062\u590D\u4F1A\u8BDD\u518D\u6295",
		  failcode_REPLY_STATUS_UNREADABLE: "\u76EE\u6807\u4F1A\u8BDD\u72B6\u6001/\u65E5\u5FD7\u8BFB\u4E0D\u51FA\uFF1Afail-closed \u4E0D\u6295\u9012\uFF08\u56DE\u704C\u7EDD\u4E0D\u81EA\u52A8\u89E6\u53D1\uFF09\u2014\u2014\u5148\u5728\u4F1A\u8BDD\u6811\u786E\u8BA4\u4F1A\u8BDD\u5728\u573A\u4E14\u5728\u8DD1\uFF0C\u518D\u91CD\u8BD5",
		  // ── 0.27 支柱②功能7：dry 预演 + 首次使用引导（工具侧结果文案；en 同键备用）──
		  dryLead: "dry \u9884\u6F14\uFF08\u96F6\u843D\u76D8\uFF09\uFF1A\u4EE5\u4E0B\u662F\u300C\u672C\u6765\u4F1A\u5199\u4EC0\u4E48\u300D\u2014\u2014\u672C\u6B21\u8C03\u7528\u6CA1\u6709\u5199\u4EFB\u4F55\u6587\u4EF6\u3001\u6CA1\u6709\u8BB0\u4EFB\u4F55\u8D26",
		  dryWouldWrite: "\u5C06\u5199\u6587\u4EF6\uFF08\u4E09\u6001\u9884\u544A\uFF09\uFF1A",
		  dryStateCreate: "\u5C06\u65B0\u5EFA",
		  dryStateOverwrite: "\u5C06\u8986\u76D6",
		  dryStateSame: "\u5C06\u76F8\u540C",
		  dryOverwriteDetail: "\uFF08\u5C06\u8986\u76D6\u6389\u73B0\u6709 {bytes} \u5B57\u8282\u5185\u5BB9\uFF0Csha256 {sha}\uFF09",
		  dryStateDetail: "\u6587\u4EF6 {file}\uFF5C{state}\uFF5C{bytes}",
		  dryIdNote: "\u7F16\u53F7\u4E3A\u672C\u6B21\u9884\u6F14\u4E34\u65F6\u751F\u6210\uFF1A\u771F\u5B9E\u5BC4\u5B58\u4F1A\u91CD\u65B0\u751F\u6210\uFF0C\u4E0D\u56FA\u5B9A\u6CBF\u7528",
		  dryNoteConditional: "\u6761\u4EF6\u6027\u5199\u5165\u672A\u9884\u6F14\uFF1A\u771F\u5B9E\u5BC4\u5B58\u540E\u82E5\u672C\u673A hippo CLI \u53EF\u7528\uFF0C\u4F1A\u53E6\u5199 <id>.hippo.jsonl \u8BB0\u5FC6\u4FA7\u8F66\uFF08dry \u4E0D\u6267\u884C\u5916\u90E8 CLI\uFF0C\u4E0D\u9884\u6F14\u6B64\u9879\uFF09",
		  dryNoteEnvelopeSigAbsent: "\u672C\u673A\u5C1A\u65E0\u7B7E\u540D\u5BC6\u94A5\uFF1A\u9884\u6F14\u6309\u672A\u7B7E\u540D\u4FE1\u5C01\u8BA1\uFF1B\u771F\u5B9E\u5BC4\u5B58\u4F1A\u751F\u6210 .signing-key.json\uFF08\u989D\u5916\u5199\u4E00\u4E2A\u6587\u4EF6\uFF09\u5E76\u4E3A\u4FE1\u5C01\u7B7E\u540D",
		  dryNoteEnvelopeSigPresent: "\u672C\u673A\u5DF2\u6709\u7B7E\u540D\u5BC6\u94A5\uFF1A\u771F\u5B9E\u5BC4\u5B58\u7684\u4FE1\u5C01\u4F1A\u5E26 HMAC \u7B7E\u540D\uFF08\u5B9E\u9645\u5B57\u8282\u6570\u6BD4\u9884\u6F14\u7565\u591A\uFF09",
		  dryGateHint: "\u672C\u6B21\u9884\u6F14\u6309\u771F\u5B9E\u5BC4\u5B58\u540C\u7BA1\u7EBF\u5224\u5B9A\u2014\u2014\u5E26\u6B64 code \u771F\u5B9E\u5BC4\u5B58\u4E5F\u4F1A\u88AB\u540C\u6837\u62D2\u6536",
		  dryGuide: [
		    "\u8FD9\u662F dry \u9884\u6F14\uFF1A\u4E0E\u771F\u5B9E\u5BC4\u5B58\u540C\u4E00\u7BA1\u7EBF\uFF08\u540C\u6837\u7684\u515C\u5E95\u3001\u5BC6\u94A5\u95F8\u4E0E\u7A7A\u58F3\u95F8\uFF09\uFF0C\u4F46\u6CA1\u6709\u5199\u4EFB\u4F55\u4E1C\u897F\u3002",
		    "\xB7 \u786E\u8BA4\u65E0\u8BEF\uFF1A\u53BB\u6389 dry\uFF08\u5176\u4F59\u53C2\u6570\u4E0D\u53D8\uFF09\u91CD\u4F20\u540C\u4E00\u8C03\u7528\uFF0C\u5373\u771F\u5B9E\u5BC4\u5B58\uFF1B",
		    "\xB7 \u516D\u6BB5\u53EF\u7F16\u8F91\uFF1A\u628A\u6539\u8FC7\u7684 goal/files/done/remaining/stopped/warnings/suggested \u968F\u8C03\u7528\u56DE\u4F20\uFF1B",
		    "\xB7 \u771F\u5B9E\u5BC4\u5B58\u53EA\u5199\u5361\u8FDB\u6536\u4EF6\u7BB1\u5E76\u63D0\u793A\u300C\u53EF\u4EE5\u53D6\u4EF6\u4E86\u300D\u2014\u2014\u63D2\u4EF6\u7EDD\u4E0D\u81EA\u52A8\u5207\u6362\u6216\u521B\u5EFA\u4F1A\u8BDD\uFF0C\u53D6\u4EF6\u6C38\u8FDC\u7531\u4F60\u53D1\u8D77\uFF1B",
		    "\xB7 \u53D6\u4EF6\uFF1A\u4EFB\u4F55 agent \u7528 handoff_inbox\uFF08action=load + \u7F16\u53F7\uFF09\u6216 /inbox \u5F00\u5DE5\u3002"
		  ].join("\n"),
		  pushGuideFirstUse: [
		    "\u7B2C\u4E00\u6B21\u4EA4\u63A5\uFF1F\u4E09\u6B65\uFF1A\u5BC4\u5B58\uFF08handoff_push\uFF0C\u53EF\u5148\u5E26 dry \u9884\u6F14\uFF09\u2192 \u4EFB\u4F55 agent \u53D6\u4EF6\uFF08handoff_inbox action=load\uFF09\u2192 \u63A5\u7740\u5E72\u3002",
		    "\u5361\u7247\u53EA\u843D\u672C\u673A\u6536\u4EF6\u7BB1\u76EE\u5F55\uFF08\u653E\u540C\u6B65\u76D8\u53EF\u8DE8\u673A\uFF09\uFF1B\u63D2\u4EF6\u4E0D\u4F1A\u81EA\u52A8\u5207\u6362\u6216\u521B\u5EFA\u4F1A\u8BDD\u2014\u2014\u6BCF\u4E00\u6B65\u90FD\u7531\u4F60\u53D1\u8D77\u3002"
		  ].join("\n")
		};
		var en = {
		  appTitle: "dsh-takeover Session Takeover",
		  appSubtitle: 'Commands \xB7 reader switches \xB7 the workbench lives behind the "Relay" chip inside the session composer',
		  refresh: "\u27F3 Refresh",
		  cmdTitle: "Commands",
		  cmdBadge: "Run in sessions \u2014 this card is read-only",
		  cmdHandoffDesc: "Park this session \u2192 inbox",
		  cmdInboxDesc: "Pick up at start (consumed once)",
		  cmdResumeDesc: "Pull {name} sessions",
		  cmdOffTitle: '{label} is off in the matrix; the command returns "disabled"',
		  inboxTitle: "Inbox overview",
		  badgePending: "Pending {n}",
		  badgeArchived: "{n} archived",
		  pendingDupChip: "Dup {n}",
		  rejectionsBadge: "Rejected {n}",
		  rejectionsTitle: "write=gate rejected at deposit, read=bad card skipped, pickup=verification failed",
		  pendingDupTitle: "Same-id duplicates deduped to first seen \u2014 multi-writer defensive count",
		  pendingDirHint: "maps to ~/.handoff/pending/",
		  archivedDirHint: "consumed cards archive to ~/.handoff/archived/ (rolling keep of the latest 50; older ones are pruned automatically)",
		  clearArchived: "Clear consumed",
		  clearConfirm: "Clear {n}?",
		  clearArchivedTitle: "Delete every consumed card under archived/ (irreversible)",
		  clearedNotice: "Cleared: the .md files of {n} consumed cards are deleted from archived/ (irreversible)",
		  dismissBtn: "Dismiss",
		  dismissingBtn: "Dismissing\u2026",
		  dismissTitle: "Not picking this one up: moved as-is into archived/ (kept for audit, not counted as consumed)",
		  dismissedNotice: "Dismissed {id} \u2014 card and envelope moved as-is into archived/",
		  emptyInbox: "Inbox is empty \u2014 no pending handoff cards yet. Deposited cards will appear here; click Pick up on a card to start, or run /inbox in a session.",
		  from: "from {name}",
		  project: "project {name}",
		  idLabel: "id {id}",
		  previewEmpty: "(card body is empty)",
		  previewHint: "\u2014 Preview is excerpted from the card body (falls back to the done section when goal is empty); run /inbox in a session to view the full card.",
		  filterPlaceholder: "Filter: title / source / id\u2026",
		  filterAria: "Instant inbox filter (matches title, source name, or id; clear to restore)",
		  filterShortcut: "Shortcuts: / focuses the filter; Ctrl/\u2318+K opens the command palette; Esc clears when non-empty",
		  // 0.27 #9: command palette (Ctrl/⌘+K front door) — item actions reuse the existing button handlers
		  paletteTitle: "Command palette",
		  palettePlaceholder: "Type to filter commands\u2026 (\u2191/\u2193 select, Enter run, Esc close)",
		  paletteEmpty: "No matching commands \u2014 try another word",
		  cmdTakeover: "Take over (first session in the browser)",
		  cmdTakeoverKeywords: "takeover take over browse \u63A5\u7BA1",
		  cmdSettings: "Open settings",
		  cmdSettingsKeywords: "settings preferences \u8BBE\u7F6E",
		  chipAll: "All",
		  newOnlyChip: "New only",
		  newOnlyAria: "Show only cards never opened",
		  chipSourceAria: "Filter pending cards by source",
		  filterEmpty: "No matching cards \u2014 clear the filter to restore the full list",
		  newBadge: "NEW",
		  groupCount: "{n} cards",
		  groupAria: "{title}, {n} cards",
		  unknownSource: "(unknown source)",
		  lowInfoGroup: "Suspiciously empty cards ({n}) \u2014 placeholder templates only, likely accidental",
		  lowInfoBadge: "empty?",
		  exportCard: "Export .md",
		  exportCardTitle: "Download this card as .md (frontmatter + 6 sections; sections not in state are noted in place, never invented)",
		  exportAll: "Export all",
		  exportAllTitle: "Download every pending card as one .md (zero-dependency, generated in the browser)",
		  exportMenu: "Export \u25BE",
		  exportMenuAria: "Export menu: all cards as .md, or the HTML report",
		  exportNoteTop: '> Exported by the dsh-takeover settings card. Contains only the fields provided by the inbox state: id / source / title / project / push time, plus the "goal" section preview (server-truncated to 240 chars; falls back to the "done" section when the goal is empty). The source session, cwd, git snapshot, tasks and the other five sections are not in state and are not invented \u2014 pick up the full card with /inbox in a session.',
		  exportSectionMissing: "(The full text of this section is not in this file: the settings-card state does not provide it. Pick up the full card with /inbox in a session.)",
		  exportHtml: "Export HTML report",
		  exportHtmlTitle: "Build a self-contained single-file HTML report and download it (9-reader support matrix + every pending card + consumed count; zero-dependency, generated in the browser, field-for-field faithful to state)",
		  envelopeArchived: "Envelope {v}",
		  envelopeArchivedTitle: "Card attachment: machine envelope ({n} chars total) \u2014 source machine and untracked-file manifest, used at pickup to verify the environment",
		  coverageBadge: "Evidence {v}",
		  coverageBadgeTitle: "Ledger coverage: share of done-section statements carrying an evidence state (x/y) \u2014 history-reported statements should always be verified before acting (see the Semantics tab in settings for the evidence grading)",
		  matrixTitle: "Support matrix (19 readers)",
		  browserTitle: "External session browser",
		  sidebarTabTitle: "Relay",
		  sidebarTabDesc: "Browse nineteen agents' sessions, one-click takeover, and the session inbox \u2014 pass context between agents and continue",
		  // 0.27 #11: resident occupancy ring (28px beside the chip, 70/85% yellow/red; click opens the workbench at the disposal action)
		  orbTitle: "Context usage {n}% \u2014 click to open the workbench at the disposal action",
		  popoverTitle: "Relay workbench",
		  popoverSubtitle: "Relay work across agents: take over external sessions, send the current one out, and pass handoff cards through the inbox.",
		  onboard1: "Click an agent on the right to browse its recent sessions",
		  onboard2: "Click Take over \u2014 a new session continues the work",
		  onboard3: "When done, click Send out to deposit it for the next runner",
		  onboardDone: "Got it",
		  closeBtn: "Close",
		  // Workbench relayout (nav rail + four views, DESIGN.md §5)
		  navAria: "Workbench views",
		  navInbox: "Inbox",
		  navBrowser: "Sessions",
		  navGuide: "Getting started",
		  navBrowserBadgeTitle: "Sessions of the auto-fronted reader ({label}); switch readers inside the view",
		  tilePending: "Pending",
		  tileArchived: "Archived",
		  tileCoverage: "Evidence",
		  tileEnvelope: "Envelope",
		  tileRejected: "Rejected",
		  tileDup: "Dup",
		  viewInboxSub: "{n} pending \xB7 consumed once \xB7 ledger-verifiable",
		  // Card-chain history (inbox view "History" block): archived-card relay ledger lookup
		  historyTitle: "History (card chain)",
		  historyToggleAria: "Expand to look up archived handoff cards (picked up or dismissed)",
		  historyBadgeTitle: "Archived cards in ~/.handoff/archived/ (rolling window keeps the latest 50)",
		  historyLoading: "Loading\u2026",
		  historyEmpty: "No archived cards yet \u2014 picked up or dismissed cards go to ~/.handoff/archived/ (rolling window keeps the latest 50; older ones are cleaned up automatically).",
		  historyLoadFail: "Failed to load history: {error}",
		  historyStopLabel: "Stopped at",
		  historyStopEmpty: "(no stop point recorded)",
		  historyChainLabel: "supersedes",
		  historyHint: "\u2014 Summary excerpted from the archived card's stopped section (truncated to 120 chars server-side); look up the full card by id in a session via handoff_inbox (action=history).",
		  viewMemorySub: "Bundle long-term memory into the handoff card for the other side",
		  versionTitle: "Plugin version (injected from package.json at build)",
		  targetGroupLabel: "Relay to:",
		  browserGroupLabel: "Whose sessions to browse:",
		  sendBtnTo: "Send to {label}",
		  settingsPointer: 'Browsing & one-click takeover live inside the session composer: click the "Relay" chip to unfold the workbench.',
		  browserHint: 'Browse + one-click takeover: click a reader to list recent local sessions; "Take over" delivers the command to a new session (falls back to copy on failure) \u2014 cards are distilled by the model, so quality follows model capability.',
		  actionSegAria: "Relay actions: browse sessions / send out / memory snapshot",
		  browserPick: "Click a reader above to start (the 19 readers are not scanned automatically)",
		  browserEmpty: "No sessions found for this reader on this machine",
		  browserTotal: "{m} total, showing the {n} most recent",
		  browserNote: "Note: {note}",
		  browserChipAria: "Choose a reader to browse",
		  browserFilterEmpty: "No matching sessions \u2014 clear the filter to restore the full list",
		  browserDisabledTitle: "{label} is disabled or unsupported; browsing unavailable",
		  filterSessionsPlaceholder: "Filter: title / cwd / id\u2026",
		  filterSessionsAria: "Instant session filter (matches title, cwd, or id; clear to restore)",
		  takeoverBtn: "Take over",
		  takeoverTitle: "Delivers the command to a new session (falls back to copy on failure)",
		  depositBtn: "Take over + deposit",
		  depositTitle: "Delivers the two-line command: the card is deposited after takeover (falls back to copy on failure)",
		  takeoverBusyBtn: "Taking over\u2026",
		  takeoverDoneBtn: "Taken over \u2713",
		  inboxBusyBtn: "Picking up\u2026",
		  deliveringBtn: "Delivering\u2026",
		  deliveredBtn: "Delivered \u2713",
		  fallbackCopyBtn: "Delivery failed \u2014 instruction copied",
		  fallbackNotice: "Delivery failed ({reason}); fell back to copying the command",
		  fallbackCopyFail: "Copy also failed",
		  copiedBtn: "Copied \u2713",
		  copyIdTitle: "Click to copy the full session id",
		  previewTurns: "{n} turns ({u} user)",
		  previewFirst: "First user request",
		  previewTail: "Recent progress",
		  previewStop: "Stopped at",
		  previewLoadFail: "Preview failed",
		  deliveredNotice: 'Created session "{title}" and delivered the prompt \u2014 click it in the session tree to watch the takeover',
		  deliveredNoticeNav: 'Created "{title}" and delivered \u2014 switched you there; close settings to watch the takeover',
		  inboxTakeBtn: "Take in new session",
		  inboxTakeTitle: "Creates a new session and delivers /inbox (consumed once)",
		  chainBadge: "\u2190 supersedes {id}",
		  chainBadgeTitle: "This card supersedes {id} (relay chain)",
		  chainFilterBtn: "Filter this chain",
		  chainFilterTitle: "Sets the filter to {id} to show cards in this relay chain",
		  subagentBadge: "subagent",
		  subagentGroup: "Subagent sessions ({n})",
		  facetCwdAria: "Filter sessions by project",
		  sessionsCount: "{n} sessions",
		  sessionsProbeFail: "session count probe failed",
		  unsupported: "not supported on this machine",
		  unsupportedNote: "not supported on this machine: {note}",
		  exportsBadge: "\u2601 exports {n}",
		  exportsBadgeTitle: "Cloud export drop: {n} exported file(s) in ~/.handoff/exports/{name}/ \u2014 the reader already ingests them (cloud sessions exported as files are directly readable)",
		  pillOk: "OK",
		  pillNo: "N/A",
		  // Yellow = unconfirmed (DESIGN.md §2 status discipline): store dir exists but 0 sessions (fake-zero sentinel) / probe failed
		  pillPending: "Unconfirmed",
		  toggleDisable: 'Disable {label} (foreign_session_read will return "disabled")',
		  toggleEnable: "Enable {label}",
		  toggleAria: "{label} ({id}) reader switch",
		  // Settings card tabs (DESIGN.md §4)
		  tabsAria: "Settings sections: commands / support matrix / switch semantics",
		  tabCmds: "Commands",
		  tabMatrix: "Support matrix",
		  tabSemantics: "Switch semantics",
		  noteSummary: "\u{1F4A1} Switch semantics",
		  noteBody: 'Disabled providers: foreign_session_read returns the canonical "disabled" error for that vendor. The /resume-* skill guidance is static text; the disabled state is surfaced through the tool error, visible to the model. A greyed row with 0 sessions means the vendor is not installed locally (or has no sessions yet) \u2014 the switch stays but there is nothing to read.',
		  noteBodyPending: 'Status pills: green "OK" = the reader works and found sessions; yellow "Unconfirmed" = the store directory exists but no sessions were found (upstream may have migrated its storage layout) or the session probe failed \u2014 not a fault, hover the row for the note; yellow "N/A" = the reader is not supported on this machine.',
		  // 0.27 pillar ③ #12: progressive disclosure — four-state/tombstone/T8/verdict jargon only here,
		  // wording mirrors the README (ledger §card, verdict §trust, tombstone §commands, T8 §write promise)
		  semWhyTitle: "Why these labels?",
		  semWhyStates: "Four-state evidence ledger: every key claim on a card carries an evidence state \u2014 CURRENT_OBSERVED (current fact) / HISTORY_REPORTED (history) / MISMATCH (contradicted) / UNAVAILABLE (unverifiable); history never poses as the present \u2014 verify before acting.",
		  semWhyVerdict: "Signature three-state verdict: pickup judges the envelope signature ok / tampered / no-key \u2014 tampering is detectable and cross-trust-domain cards are not false-positived.",
		  semWhyTombstone: "Archived tombstone: consumed cards rest in archived/ as the tombstone \u2014 they never replay on another machine.",
		  semWhyT8: "T8 hard line: external harness session stores are never written (threat model T8) \u2014 reads are zero-write, and card bodies carry pointers, never the source text.",
		  loading: "Loading\u2026",
		  noTime: "(no time)",
		  renderErrorTitle: "dsh-takeover render error (paste the trace below to the maintainer)",
		  reportTitle: "dsh-takeover Handoff Report",
		  reportSubtitle: "Session takeover inbox snapshot (19 readers \xB7 pending cards \xB7 consumed count)",
		  reportGenerated: "Generated at {n}",
		  reportNote: 'Exported by the dsh-takeover settings card as a self-contained single-file HTML. Contains only what /dsh-takeover/state returns right now: pending cards (id / source / title / project / push time and the "goal" section preview), the 9-reader support matrix and the consumed count. The other five card sections, the source session and git snapshots are not in state and are not invented \u2014 pick up full cards with /inbox in a session.',
		  reportStatPending: "Pending",
		  reportStatArchived: "Archived",
		  reportStatProviders: "Readers (enabled/total)",
		  reportPendingEmpty: "Inbox is empty \u2014 no pending cards right now.",
		  reportSkipped: "{n} unparseable cards were skipped (not listed below)",
		  reportLabelFrom: "Source",
		  reportLabelProject: "Project",
		  reportLabelTime: "Pushed at",
		  reportLabelPreview: "Goal preview",
		  reportDisabled: "disabled",
		  // Send out (outbound)
		  sendTitle: "Send out",
		  sendHint: "Hand this session to another agent: one click queues the deposit instruction into this session; the card lands in the shared inbox and the other side picks it up.",
		  sendHintCopy: "Hand this session to another agent: copy the deposit instruction into this session's composer; the card lands in the shared inbox and the other side picks it up.",
		  sendBtn: "Send out",
		  sendBtnTitle: "Queue the /handoff deposit instruction into the current session (runs after the current turn)",
		  sendBusy: "Sending\u2026",
		  sentNotice: "Queued into this session: the agent is distilling and depositing \u2014 the card will appear in the inbox shortly.",
		  sendCopiedNotice: "Deposit instruction copied: paste it into this session's composer to deposit.",
		  sendFallbackNotice: "One-click send failed; instruction copied (pasting it works the same)",
		  pickupGuideTitle: "How does the other side pick up?",
		  pickupGuideIntro: "Paste into {label}'s input (implementations with this plugin swap the id for the real card id):",
		  pickupGuideDsh: 'If the other side is DSH with this plugin: click "Pick up" in its workbench inbox directly.',
		  // Memory snapshot
		  memoryTitle: "Memory snapshot",
		  memoryHint: `Bundle each agent's memory files (CLAUDE.md / AGENTS.md / .cursorrules\u2026) into one handoff card \u2014 sessions hand over, and so does memory. The picker absorbs the "suggested" section into its own memory files.`,
		  memoryExpandHint: "Expand to scan local memory files\u2026",
		  memoryScanning: "Scanning\u2026",
		  memoryNone: 'No existing memory files found (vendors without a documented convention are not scanned \u2014 that is not "unsupported").',
		  memoryMissingNote: "{n} other known memory paths had no files on this machine \u2014 omitted.",
		  memoryPushBtn: "Create memory card ({n} sources)",
		  memoryPushBtnTitle: "Pack the selected memories into one handoff card in the inbox (secret gate and coverage discipline apply, same as session cards)",
		  memoryPushing: "Packing\u2026",
		  memoryPushedNotice: "Memory card is in the inbox ({n} sources).",
		  // Lifeboat: salvage the running session state without the model (inbox toolbar; rendered only with a sessionId seat)
		  lifeboatBtn: "\u{1F6DF} Lifeboat",
		  lifeboatBusy: "Salvaging\u2026",
		  lifeboatTitle: "Context blown? Salvage without the model: distill this session's event stream deterministically into one handoff card and deposit it to the inbox (a fallback skeleton card is deposited when the event stream is unreadable)",
		  lifeboatNotice: "\u{1F6DF} Salvaged: this session is deposited as card {id} (see inbox)",
		  lifeboatSynced: "; cross-machine sync done",
		  lifeboatSyncFail: "cross-machine sync failed",
		  // Help / FAQ
		  helpTitle: "Help / FAQ",
		  // 0.27 #10: keyboard grammar cheat sheet (G-chord view jumps / J K cursor / Enter takeover)
		  kbdTitle: "Keyboard cheatsheet",
		  kbdRowViews: "Jump to Inbox / Sessions / Send out / Memory / Getting started",
		  kbdRowCursor: "Move the selection down / up across pending cards",
		  kbdRowTake: 'Take over the selected card (same as the "Take in new session" button)',
		  kbdRowFilter: "Focus the inbox filter",
		  kbdRowPalette: "Open the command palette",
		  kbdRowRail: "Cycle views on the nav rail (existing behavior, unchanged)",
		  kbdRowEsc: "Close palette / clear the filter (clears first when non-empty)",
		  qa1q: "What is this?",
		  qa1a: "Relay: hand half-finished work from one agent to another \u2014 sessions and memory both. Either direction: external agents into DSH, or DSH out to external agents.",
		  qa2q: "What is the inbox?",
		  qa2a: "Where handoff cards live (~/.handoff/pending/; put it on a synced drive to go cross-machine). Deposit = put a card in; pickup = consume once (the card moves to archived).",
		  qa3q: 'Difference between "Take over" / "Take over + deposit" / "Pick up"?',
		  qa3a: "Take over = continue an external session in a new DSH session; Take over + deposit = also leave a card in the inbox (for a third runner); Pick up = start from a card in the inbox.",
		  qa4q: 'What does "Evidence 12/14" mean?',
		  qa4a: '12 of 14 progress statements on the card carry a ledger state (current-observed / history-reported / mismatch / unavailable). Higher is more trustworthy; by discipline, "history-reported" items should be verified before acting.',
		  qa5q: 'What is the "machine envelope"?',
		  qa5a: "A small JSON attachment archived with the card: source machine info, untracked-file manifest, test hints. It helps verify the environment at pickup and never enters model context.",
		  qa6q: 'What does "\u2190 relayed from" mean?',
		  qa6a: `Relay chain marker: this card supersedes a previous card. "Only this chain" filters related cards so you can see the task's relay history.`,
		  qa7q: "What about privacy?",
		  qa7a: "Everything reads local files only; data stays in ~/.handoff/ (synced drive is your choice). Nothing is uploaded to any server, and the panel API accepts loopback connections only.",
		  qa8q: "Three steps to start?",
		  qa8a: '\u2460 Click a vendor (e.g. Claude Code) in the right column to browse its sessions; \u2461 click "Take over" \u2014 a new session continues it; \u2462 when done, click "Send out" to hand it to the next runner.',
		  // 0.27 #12: second-level glossary for card labels (README wording; full version in the Semantics tab)
		  qa9q: "What do the card labels (four-state / three-state verdict / tombstone / T8) mean?",
		  qa9a: "Four-state evidence ledger: card claims carry CURRENT_OBSERVED / HISTORY_REPORTED / MISMATCH / UNAVAILABLE \u2014 history never poses as the present; signature three-state verdict: pickup verifies ok / tampered / no-key, tampering is detectable and cross-trust-domain cards are not false-positived; consumed cards rest in archived/ as the tombstone and never replay on another machine; external harness session stores are never written (threat model T8 hard line) \u2014 card bodies carry pointers, never the source text.",
		  // Machine switching (0.2.0): settings card fourth tab + overview tile
		  tabSync: "Switch",
		  syncLead: 'Move the inbox (pending/archived cards plus the signing key) across machines via a git repository: deposit on the old machine and hit "Sync now"; enable the same repo URL on the new machine and hit "Sync now" \u2014 the cards appear in its inbox.',
		  syncNotConfigured: "Not enabled yet: enter a git repository URL (private repo; credentials stay with system git, never inside the plugin).",
		  syncRemoteLabel: "Repository URL",
		  syncRemotePlaceholder: "https://github.com/you/handoff.git \xB7 git@host:path \xB7 local path",
		  syncEnable: "Enable sync",
		  syncUpdate: "Update URL",
		  syncNowLabel: "Sync now",
		  syncBusy: "Syncing\u2026 (git network operations, up to ~1 minute)",
		  syncScopeNote: "Scope: every card and machine envelope in pending/ and archived/ plus the signing key; machine-local records (lifecycle log, relay provenance, plugin switches) never sync. Consumed cards do not replay on the other machine \u2014 archived/ acts as the tombstone.",
		  syncStateUpToDate: "Up to date with remote",
		  syncStateBehind: "{n} commits behind",
		  syncStateAhead: "{n} commits ahead",
		  syncStateDirty: "{n} files to commit",
		  syncLastSync: "Last sync {at}",
		  syncLastError: "Last sync failed",
		  syncRemoteNow: "Remote {remote}",
		  tileSync: "Sync",
		  tileSyncTitle: 'Machine-switch sync status: open the "Switch" tab to act on it',
		  // Environment backup (0.2.0 wave2): settings card fifth tab
		  tabEnv: "Env",
		  envLead: "Pack the whole DSH family (settings / plugin registrations / session library / user skills / workspace registries) into one encrypted file that rides machine-switch sync: back up on the old machine, preview-then-restore on the new one, rollback if unhappy.",
		  envPassLabel: "Encryption passphrase",
		  envPassPlaceholder: "\u22658 chars, never stored; if forgotten the backup is unrecoverable",
		  envBackupNow: "Back up now",
		  envBusy: "Working\u2026 (pack + encrypt)",
		  envBackupsTitle: "Backups (latest 3 kept)",
		  envNoBackups: 'No backups yet. Enter a passphrase and hit "Back up now".',
		  envDry: "Preview",
		  envDrySummary: "Would create {n1} / overwrite {n2} / identical {n3}",
		  envApply: "Restore",
		  envCancel: "Cancel",
		  envRollback: "Roll back this restore",
		  envScopeNote: "Scope: DSH settings/plugin registrations/session library/registries + ~/.agents/skills + ZCode user layer; node_modules/caches/logs excluded (replantable). Credential files exist only inside the encrypted archive; the passphrase is never stored \u2014 forget it and the backup is unrecoverable. Archives ride machine-switch sync (latest 3 kept).",
		  envSize: "{n} MB",
		  // Context warning (0.26 integration): health tile / nav alert badge / alert strip — the basis
		  // text comes from the host-side probe; UI wording is the shell only, aligned with tool-side copy
		  tileContext: "Context",
		  contextBadgeTitle: "Context check: {level} \u2014 open Inbox for the basis and actions",
		  contextLevelOk: "OK",
		  contextLevelWarn: "warning",
		  contextLevelCritical: "critical",
		  contextLevelUnknown: "no data",
		  contextStripLead: "\u{1F50D} Context check:",
		  contextStripLifeboatBtn: "\u{1F6DF} Lifeboat salvage",
		  contextStripDepositBtn: "Deposit this session",
		  contextStripDepositTitle: "Queue the deposit instruction into this session and hand off early (existing send path)",
		  contextActionLifeboat: "Suggested: lifeboat salvage (model-free)",
		  contextActionDeposit: "Suggested: deposit early",
		  // Recovery card (0.3 flagship-3 lifeboat 2.0 wiring): actionable steps ride the decision strip; step strings are server data, not commands
		  recoveryCardLead: "\u{1F6DF} Recovery card:",
		  recoveryCardBlocked: "blocked",
		  recoveryCardUnknowns: "Missing data",
		  // Team & device acknowledgement (0.3-S1 wiring): lazy-loaded read-only view of the v3/team + v3/devices real ledgers
		  teamDeviceTitle: "\u{1F9E9} Team & devices",
		  teamDeviceToggleAria: "Expand or collapse team worker status and device acknowledgement (read-only)",
		  teamDeviceBadgeTitle: "Workers needing human attention (Attention/blocked/failed)",
		  teamDeviceLoading: "Loading team and device status\u2026",
		  teamDeviceEmptyNote: " (worker states and device acknowledgements appear here once recorded in the v3 team/devices ledgers; this view is read-only)",
		  teamSectionTitle: "Team worker status cards (worker-reported snapshots, unverified by the bridge)",
		  teamFail: "Team status unavailable: {error}",
		  teamUrgentLead: "Most urgent:",
		  teamNoneNeeded: "No worker needs a human right now (ready: {n})",
		  teamNoneActionable: "No actionable workers in this team (ready folded into counts)",
		  teamReadyFold: "ready {n}",
		  teamReadyFoldTitle: "Ready-worker folded count (details not expanded)",
		  teamQuestion: "Question",
		  deviceSectionTitle: "Device acknowledgement",
		  deviceViewLabel: "Device view",
		  deviceFail: "Device view unavailable: {error}",
		  deviceEmpty: "Device inbox is empty (honest empty state)",
		  deviceNeedsMe: "Needs me: {n}",
		  deviceMine: "Mine: {n}",
		  deviceArchived: "Archived: {n}",
		  deviceStale: "Stale: {n}",
		  deviceOther: "Held by other devices: {n} (not hidden)",
		  // Continuation receipt (0.26 integration): history-block markers keyed on extras.receipt.for, no new tab
		  receiptContinued: "continued",
		  receiptContinuedTitle: "This card was picked up and continued: a continuation receipt card points at it (ledger: continued)",
		  receiptForBadge: "receipt",
		  receiptForTitle: "This is the continuation receipt for source card {id} (picked up \u2192 receipt: four-state evidence on the card)",
		  // ── 0.26 extension wave wiring: inbox triage (pin / body search / restore) ──
		  pinBadge: "pinned",
		  pinBadgeTitle: "Pinned: shown at the top of the inbox; the pin expires silently once the card is picked up or dismissed",
		  pinBtn: "Pin",
		  pinBtnTitle: "Pin this card (shown at the top of the inbox; a local view that does not affect other machines)",
		  unpinBtn: "Unpin",
		  unpinBtnTitle: "Remove this card from the pinned view",
		  pinBusyBtn: "Working\u2026",
		  pinnedNotice: "Pinned: {id}",
		  unpinnedNotice: "Unpinned: {id}",
		  includeBodyChip: "in body",
		  includeBodyAria: "Include card body in the search (reads full text per card, slower)",
		  includeBodyTitle: "When checked, each card\u2019s .md full text is matched with per-line hit excerpts (tens of milliseconds linear scan, no index)",
		  bodyHitLabel: "Body hit",
		  bodySearchFail: "Body search failed: {error}",
		  restoreBtn: "Restore",
		  restoreBtnTitle: "Move this archived card back into the pending inbox (inverse of dismiss; refused when a live card with the same id exists in pending/)",
		  restoringBtn: "Restoring\u2026",
		  restoredNotice: "Restored to inbox: {id} ({n} files)",
		  // ── 0.26 extension wave wiring: bus checkup (doctor) ──
		  doctorTile: "Checkup",
		  doctorTileTitle: "Bus checkup found {n} findings: error\xD7{e} \xB7 warn\xD7{w} \xB7 info\xD7{i} \u2014 see the Inbox view for details",
		  doctorTitle: "Bus checkup",
		  doctorBadgeTitle: "Findings graded by severity: error=pickup certainly affected; warn=real defect, pickup not blocked; info=expected rolling audit residue",
		  doctorSevError: "error",
		  doctorSevWarn: "warn",
		  doctorSevInfo: "info",
		  doctorScanned: "Scanned: {p} pending cards \xB7 {a} archived cards \xB7 sidecars pending {ps} + archived {as}",
		  doctorNotes: "Degraded notes",
		  doctorIssueAria: "Bus checkup findings list",
		  // ── 0.26 extension wave wiring: auto-upgrade snapshot evidence (snapshot) ──
		  autoSnapshotLine: "Upgrade guard: {detail}",
		  autoSnapshotTitle: "On activation the plugin checks the host version and auto-snapshots an encrypted backup when it changed (latest one kept; manual backups untouched)",
		  // ── 0.26 third wave wiring: relay ledger (ledger, lazy block via GET state?ledger=1) ──
		  ledgerTitle: "Relay ledger",
		  ledgerToggleAria: "Expand the relay ledger: chains / zombies / closed-set counts read from three sources (read-only, no scoring)",
		  ledgerBadgeTitle: "Three-source ledger: relay pickup records \xD7 lifecycle log \xD7 pending/archived cards; read-only, no scoring",
		  ledgerLoading: "Reading the ledger\u2026",
		  ledgerEmpty: "The ledger is empty \u2014 no relay has happened yet (no relay records, no lifecycle events, no cards in pending/archived).",
		  ledgerLoadFail: "Failed to read the ledger: {error}",
		  ledgerCountLine: "{x} continued / {y} abandoned / {z} zombie (batons n={n})",
		  ledgerCountsLifeboat: "; {m} lifeboat-salvaged",
		  ledgerCountsTitle: "Closed-set counts (as-is, no continuation rate)",
		  ledgerZombiesTitle: "Zombies on the books ({n})",
		  ledgerZombieTitle: "A pickup record exists but the card is still in pending/ (evidence of pick-then-abandon)",
		  ledgerLifeboatBadge: "lifeboat",
		  ledgerLifeboatTitle: "Lifeboat salvage target: born on the books; a different cause than ordinary zombies \u2014 never mixed into the zombie bucket",
		  ledgerChainsTitle: "Relay chains ({n})",
		  ledgerChainlessNote: "{n} chainless cards: never superseded anything and not superseded \u2014 counted only, kept off the chain view",
		  ledgerCycleBadge: "cycle",
		  ledgerCycleTitle: "supersedes forms a cycle (ids on the cycle: {ids}) \u2014 ledger stays, marked only",
		  ledgerForkBadge: "fork",
		  ledgerForkTitle: "{n} cards supersede the same parent: {ids} \u2014 ledger stays, marked only",
		  ledgerBrokenBadge: "broken\u2192{id}",
		  ledgerBrokenTitle: "supersedes points at {id}, which is not on the books \u2014 ledger stays, marked only",
		  ledgerReceiptBadge: "receipt",
		  ledgerReceiptTitle: "Continuation receipt card: points at source card {id} (pickup \u2192 receipt)",
		  ledgerUnjoinedTitle: "Unjoined rows ({n}) \u2014 listed as-is, not forced into the ledger",
		  // ── 0.26 third wave wiring: directed delivery buckets (directed/sendto) ──
		  mineBadge: "For this machine",
		  mineBadgeTitle: "to=machine:{name}: addressed to this machine (machine name {name} from machine.json; two machines sharing a name claim each other's cards \u2014 rename to fix)",
		  othersBadge: "For another machine",
		  othersBadgeTitle: "to=machine:{name}: addressed to another machine, not claimed here; the card rode sync over \u2014 check the to field on the card",
		  mineChip: "For this machine",
		  mineChipAria: "Show only cards addressed to this machine (to=machine:this machine)",
		  mineChipTitle: "This machine's name: {name} (from ~/.handoff/machine.json, falls back to hostname)",
		  // ── 0.26 third wave wiring: session browser "Running" filter (needs hkkz9522#61 + context#266) ──
		  runChip: "Running",
		  runChipAria: "Show only external sessions with running evidence",
		  runChipTitle: "Evidence rule: a live takeover session on this machine is carrying it (host session store \xD7 relay provenance); whether it is actively running on the vendor's native side is unknowable \u2014 sessions without evidence get no claim",
		  runChipUnknownTitle: "Running state unknowable: the host session surface is absent (older host or service not mounted), nothing can be judged",
		  runBadgeTitle: "Running evidence: the takeover session carrying it is still alive on this machine; native-side activity is unknowable",
		  runEmpty: 'No sessions with judgeable running evidence \u2014 only "taken over here and the takeover session is still alive" is judgeable; native running state of the rest is unknowable',
		  // ── 0.26 third wave wiring: takeover preflight (gate in front of the takeover button) ──
		  preflightBusy: "Prechecking\u2026",
		  preflightDeclineBanner: "\u26D4 Takeover not advised: {basis}",
		  preflightWoundedBanner: "\u26A0 Wounded takeover: {n} findings \u2014 review each before proceeding",
		  preflightWoundAria: "Takeover precheck findings",
		  preflightProceedBtn: "Take over anyway",
		  preflightReadyNote: "Precheck passed (notes): {basis}",
		  preflightFailNote: "Precheck unavailable ({error}); proceeding fail-open",
		  // ── 0.27 pillar ①: reviewable handoff (preview-confirm / anchor / readback / relay jump) ──
		  hpHint: "The six-section draft is derived deterministically from the session event stream (no LLM rewrite). Edit any section; cancel changes nothing, confirm deposits.",
		  previewTitle: "Handoff preview \xB7 confirm six sections",
		  previewCancel: "Cancel",
		  previewCancelTitle: "Close the preview without depositing or changing any state",
		  previewConfirm: "Confirm & deposit",
		  previewConfirmTitle: "Deposit the current six sections as a handoff card into the inbox",
		  previewBusy: "Depositing\u2026",
		  previewFieldGoal: "\u2460 Goal",
		  previewFieldFiles: "\u2461 Files",
		  previewFieldDone: "\u2462 Done",
		  previewFieldRemaining: "\u2463 Remaining",
		  previewFieldStopped: "\u2464 Stopped",
		  previewFieldWarnings: "\u2465 Warnings",
		  anchorTitle: "Machine anchor (value-faithful, not LLM-rewritten)",
		  anchorHead: "HEAD",
		  anchorBranch: "Branch",
		  anchorDirty: "Uncommitted files",
		  anchorLastCmd: "Last command",
		  anchorLastOut: "Output excerpt",
		  anchorNone: "(none)",
		  anchorCard: "Anchor card",
		  relayJumpTitle: "Relay jumps",
		  relayFrom: "Relayed from",
		  relayFromTitle: "Jump to the source (parent) card: {id}",
		  relayTo: "Handed off to",
		  relayToTitle: "Jump to the (child) card that continues it: {id}",
		  relayCardJump: "View whole card",
		  relayCardTitle: "Look up the whole card (query set to card id): {id}",
		  relayBadLink: "Bad link: target card {id} is not in the ledger, disabled",
		  relayCycleStop: "Cycle detected, stopped (ledger intact, cycle not broken)",
		  relayDisabled: "Disabled",
		  // ── 0.27 pillar ② #5: failure reason codes (failcode_ prefix; closed set in src/tools.ts FAIL_CODES) ──
		  failcode_UNKNOWN: "Unclassified failure: the raw error is attached below \u2014 use it to diagnose; report it with this message if it recurs",
		  failcode_SECRET_GATE: "Secret gate blocked: the card content looks like it carries a secret \u2014 redact and retry, or pass allowSecrets: true to override (the bypass is recorded)",
		  failcode_NO_COMPACTABLE_RANGE: "Nothing handoff-ready: all six sections are placeholder fallbacks and none hand-written (no compactable range in the event stream) \u2014 distill the sections yourself, or pass confirmSkeleton: true",
		  failcode_PATCH_TOO_LARGE: "Uncommitted changes too large: the patch could not ride the card (over the cap and self-collection failed) \u2014 commit/push first or shrink the diff",
		  failcode_SIGNATURE_MISMATCH: "Envelope signature mismatch: the picked-up card does not match the writer-side signature \u2014 possibly tampered or corrupted; verify key claims against git first",
		  failcode_GIT_CONFLICT: "Sync merge conflict: both sides changed the same files; the merge was aborted and local files are untouched \u2014 resolve locally, then re-deposit, or use a fresh repo URL",
		  failcode_GIT_TIMEOUT: "git operation timed out: network unreachable or credential prompts disabled \u2014 check network and credentials, then retry",
		  failcode_GIT_ERROR: "git command failed: see the raw error \u2014 usually a remote or permission problem",
		  failcode_GIT_DRIFT: "Git drift: the picked-up scene differs from the card snapshot (the repo moved on) \u2014 trust the current repo and verify claims one by one",
		  failcode_SYNC_NOT_CONFIGURED: 'Machine-switch sync is not enabled: fill in a repo URL and enable it on the settings card "Switch" tab',
		  failcode_REMOTE_URL_INVALID: "Invalid repository URL: use https / ssh / git or a local bare-repo path",
		  failcode_REMOTE_CREDENTIALS_REJECTED: "The repository URL must not embed credentials (user:pass@) \u2014 hand them to system git (credential helper / ssh key)",
		  failcode_PASSPHRASE_INVALID: "Passphrase invalid or wrong: backup passphrases are \u22658 chars; a decryption failure means the wrong passphrase (nothing leaked)",
		  failcode_BACKUP_NOT_FOUND: "No valid environment backup found: run handoff_env action=backup first, or check the file argument",
		  failcode_CONFIRM_REQUIRED: "This is an overwriting action: preview with dry first, then pass confirm: true",
		  failcode_ID_MISSING: "Missing identifier: pass the id / reference / session id to act on",
		  failcode_ID_INVALID: "Invalid identifier: ids look like ho-xxxx-xxxx; path traversal and oversized values are rejected",
		  failcode_CARD_NOT_FOUND: "No such card in the inbox: it may already be picked up (consumed once) or never existed \u2014 list pending cards with action=list",
		  failcode_CARD_TOO_LARGE: "Card over the size cap: rejected (the card stays in the inbox) \u2014 ask the sender to split or slim it down",
		  failcode_PICKUP_CONFLICT: "Another process is picking up this card: retry shortly (concurrency guard; the card cannot be consumed twice)",
		  failcode_CARD_UNREADABLE: "Card cannot be rendered: pickup refused, the card stays in the inbox \u2014 ask the sender to fix and re-deposit",
		  failcode_NAME_CONFLICT: "A file with the same name already exists at the target: resolve the conflict before retrying",
		  failcode_ACTION_UNKNOWN: "Unknown action name: pass a supported action / mode per the tool docs",
		  failcode_CONTEXT_RANGE_INVALID: "Invalid readback count: a positive integer up to 50 per call \u2014 narrow the range and read in batches",
		  failcode_CONTEXT_OUT_OF_RANGE: "Readback out of range: requested more events than the source session has \u2014 reduce the count",
		  failcode_CONTEXT_POINTER_STALE: "Stale card pointer: the source session has fewer events than at deposit (it may have been compacted) \u2014 the original text cannot be read back and will not be invented",
		  failcode_SESSION_UNAVAILABLE: "Source session stream unreadable: the session is absent or closed \u2014 readback failed; the card pointer is unchanged",
		  failcode_SESSION_NOT_FOUND: "Session not present: the target session does not exist or is closed \u2014 this action needs a live target",
		  failcode_CONTROLLER_UNAVAILABLE: "Host lacks the session controller: one-click takeover/send is unavailable \u2014 fell back to the copy-instruction path (pasting works the same)",
		  failcode_PROVIDER_DISABLED: "The target vendor is disabled: re-enable it in the settings support matrix, then take over",
		  failcode_PROVIDER_UNSUPPORTED: 'This reader is unsupported on this machine: see the "N/A" rows in the settings support matrix',
		  failcode_PROVIDER_UNKNOWN: "Unknown vendor: pass a provider name listed in the support matrix",
		  failcode_TOKEN_METER_UNAVAILABLE: "Official cost projection unavailable: tokenMeter absent or no projection data for this session \u2014 alerts use the event-stream basis only; depositing is unaffected",
		  // ── 0.3 flagship 2 F2a reply codes (closed set in src/tools.ts FAIL_CODES, pure surface src/reply.ts) ──
		  failcode_REPLY_STOPPED: "The target session has been stopped (a user stop wins): reply delivery is held \u2014 this is an honest gate, not a malfunction; pass confirm: true to override explicitly, or resume the session first",
		  failcode_REPLY_STATUS_UNREADABLE: "Target session status/log unreadable: fail-closed, not delivered (a reply never auto-fires) \u2014 confirm the session exists and is running in the session tree, then retry",
		  // ── 0.27 pillar ② #7: dry rehearsal + first-use guide ──
		  dryLead: "dry rehearsal (zero writes): here is what would have been written \u2014 this call wrote no files and recorded no ledger entries",
		  dryWouldWrite: "Files that would be written (three-state):",
		  dryStateCreate: "would create",
		  dryStateOverwrite: "would overwrite",
		  dryStateSame: "identical",
		  dryOverwriteDetail: " (would replace {bytes} existing bytes, sha256 {sha})",
		  dryStateDetail: "file {file} | {state} | {bytes}",
		  dryIdNote: "The id was generated for this rehearsal: a real deposit generates a fresh one",
		  dryNoteConditional: "Conditional write not rehearsed: after a real deposit, if the local hippo CLI is available an extra <id>.hippo.jsonl memory sidecar is written (dry does not run external CLIs)",
		  dryNoteEnvelopeSigAbsent: "No signing key on this machine yet: the rehearsal counts an unsigned envelope; a real deposit generates .signing-key.json (one extra file) and signs the envelope",
		  dryNoteEnvelopeSigPresent: "A signing key already exists: the real envelope will carry an HMAC signature (slightly more bytes than rehearsed)",
		  dryGateHint: "This rehearsal was judged by the same pipeline as a real deposit \u2014 a real deposit would be rejected for the same reason",
		  dryGuide: [
		    "This is a dry rehearsal: same pipeline as a real deposit (same fallbacks, secret gate and skeleton gate), but nothing is written.",
		    "\xB7 To confirm: resend the same call without dry (all other arguments unchanged) \u2014 that is the real deposit;",
		    "\xB7 Sections are editable: pass your edited goal/files/done/remaining/stopped/warnings/suggested back with the call;",
		    "\xB7 A real deposit only writes the card into the inbox and tells you it is ready for pickup \u2014 the plugin never switches or creates sessions on its own; pickup is always started by you;",
		    "\xB7 Pickup: any agent runs handoff_inbox (action=load + id) or /inbox to start."
		  ].join("\n"),
		  pushGuideFirstUse: [
		    "First handoff? Three steps: deposit (handoff_push; add dry to rehearse first) \u2192 any agent picks up (handoff_inbox action=load) \u2192 keep working.",
		    "Cards only land in the local inbox directory (put it on a synced drive to go cross-machine); the plugin never switches or creates sessions \u2014 every step is started by you."
		  ].join("\n")
		};
		var DICTS = { zh, en };
		function interpolate(template, params) {
		  if (params === void 0) return template;
		  return template.replace(/\{(\w+)\}/g, (raw, key) => {
		    const v = params[key];
		    return v === void 0 ? raw : String(v);
		  });
		}
		function failCodeText(code, lang = "zh") {
		  const dict = lang === "en" ? DICTS.en : DICTS.zh;
		  return dict[`failcode_${code}`] ?? dict["failcode_UNKNOWN"] ?? String(code);
		}
		
		// src/inbox-view.ts
		function filterPending(rows, query, labelOf, source, newOnlyIds) {
		  let out = rows;
		  if (source) out = out.filter((p) => p.agent === source);
		  if (newOnlyIds) out = out.filter((p) => newOnlyIds.has(p.id));
		  const q = query.trim().toLowerCase();
		  if (q === "") return out;
		  return out.filter((p) => {
		    const title = typeof p.title === "string" ? p.title : "";
		    const id = typeof p.id === "string" ? p.id : "";
		    const agent = typeof p.agent === "string" ? p.agent : "";
		    const supersedes = typeof p.supersedes === "string" ? p.supersedes.toLowerCase() : "";
		    return title.toLowerCase().includes(q) || id.toLowerCase().includes(q) || agent.toLowerCase().includes(q) || supersedes.includes(q) || labelOf(p.agent ?? "").toLowerCase().includes(q);
		  });
		}
		function sourceFacets(rows) {
		  const counts = /* @__PURE__ */ new Map();
		  for (const r of rows) counts.set(r.agent, (counts.get(r.agent) ?? 0) + 1);
		  return [...counts.entries()].map(([agent, count]) => ({ agent, count }));
		}
		var MACHINE_SCHEME_VIEW = "machine:";
		function addressBucketOf(row, selfName) {
		  const to = row?.to;
		  if (typeof to !== "string") return "any";
		  const trimmed = to.trim();
		  if (!trimmed.startsWith(MACHINE_SCHEME_VIEW)) return "any";
		  const name = trimmed.slice(MACHINE_SCHEME_VIEW.length).trim().toLowerCase();
		  if (name === "" || /[\\/]/.test(name)) return "any";
		  const self = String(selfName ?? "").trim().toLowerCase();
		  return name === self ? "mine" : "others";
		}
		function pointedMachineOf(to) {
		  if (typeof to !== "string") return "";
		  const trimmed = to.trim();
		  if (!trimmed.startsWith(MACHINE_SCHEME_VIEW)) return "";
		  const name = trimmed.slice(MACHINE_SCHEME_VIEW.length).trim().toLowerCase();
		  return name === "" || /[\\/]/.test(name) ? "" : name;
		}
		function groupAdjacent(rows) {
		  const groups = [];
		  let cur = null;
		  for (const p of rows) {
		    if (cur !== null && p.title !== "" && p.agent === cur.agent && p.title === cur.title) {
		      cur.rows.push(p);
		    } else {
		      cur = { key: `g-${groups.length}-${p.id}`, agent: p.agent, title: p.title, rows: [p] };
		      groups.push(cur);
		    }
		  }
		  return groups;
		}
		function fnv1a(text) {
		  let h = 2166136261;
		  for (let i = 0; i < text.length; i++) {
		    h ^= text.charCodeAt(i);
		    h = Math.imul(h, 16777619);
		  }
		  return (h >>> 0).toString(16).padStart(8, "0");
		}
		function seenStorageKey(home) {
		  return `dsh-takeover.seen.v1.${fnv1a(home)}`;
		}
		var SEEN_CAP = 1e3;
		function loadSeenSet(store, key) {
		  if (store === null) return /* @__PURE__ */ new Set();
		  try {
		    const raw = store.getItem(key);
		    if (raw === null) return /* @__PURE__ */ new Set();
		    const parsed = JSON.parse(raw);
		    if (!Array.isArray(parsed)) return /* @__PURE__ */ new Set();
		    return new Set(parsed.filter((x) => typeof x === "string"));
		  } catch {
		    return /* @__PURE__ */ new Set();
		  }
		}
		function saveSeenSet(store, key, ids) {
		  if (store === null) return;
		  try {
		    const list = [...ids];
		    store.setItem(key, JSON.stringify(list.length > SEEN_CAP ? list.slice(list.length - SEEN_CAP) : list));
		  } catch {
		  }
		}
		function newIdsOf(rows, seen) {
		  return rows.filter((p) => !seen.has(p.id)).map((p) => p.id);
		}
		var SECTION_HEADINGS = [
		  ["goal", "\u76EE\u6807"],
		  ["files", "\u6D89\u53CA\u6587\u4EF6"],
		  ["done", "\u505A\u5230\u54EA"],
		  ["remaining", "\u8FD8\u5DEE\u4EC0\u4E48"],
		  ["stopped", "\u505C\u5728\u54EA"],
		  ["warnings", "\u8BFB\u8005\u8B66\u544A"]
		];
		function yamlQuote(value) {
		  const stripped = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\r]/g, "");
		  const escaped = stripped.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\t/g, "\\t");
		  return `"${escaped}"`;
		}
		function cardMarkdown(p, notes) {
		  const lines = [
		    "---",
		    "handoff: 1",
		    `id: ${yamlQuote(p.id)}`,
		    "from:",
		    `  agent: ${yamlQuote(p.agent)}`,
		    `  title: ${yamlQuote(p.title)}`,
		    `project: ${yamlQuote(p.project)}`,
		    `pushed_at: ${yamlQuote(p.pushedAt)}`,
		    "---",
		    "",
		    notes.top,
		    ""
		  ];
		  for (const [key, heading] of SECTION_HEADINGS) {
		    let body = notes.missing;
		    if (key === "goal" && !p.previewFromDone && p.preview !== "") body = p.preview;
		    if (key === "done" && p.previewFromDone && p.preview !== "") body = p.preview;
		    lines.push(`## ${heading}`, "", body, "");
		  }
		  return lines.join("\n");
		}
		function pendingListMarkdown(rows, notes) {
		  if (rows.length === 0) return "";
		  return rows.map((p) => cardMarkdown(p, notes).trimEnd()).join("\n\n---\n\n") + "\n";
		}
		function displayTitleOf(p) {
		  const t = p.title.trim();
		  const idStem = p.id.replace(/\.md$/, "");
		  if (t !== "" && t !== idStem) return t;
		  const lines = p.preview.split("\n").map((l) => l.trim());
		  const line = lines.find((l) => l !== "" && !l.startsWith("#")) ?? "";
		  const cleaned = line.replace(/^[-*\d.、\s]+/, "").trim();
		  if (cleaned === "") return idStem;
		  return cleaned.length > 48 ? `${cleaned.slice(0, 48)}\u2026` : cleaned;
		}
		
		// src/v3-view.ts
		function obj(v) {
		  return v !== null && typeof v === "object" && !Array.isArray(v) ? v : null;
		}
		function recoveryCardView(card) {
		  const o = obj(card);
		  if (o === null) return null;
		  if (o["ok"] === false) return null;
		  const trigger = typeof o["trigger"] === "string" ? o["trigger"] : "";
		  if (trigger === "") return null;
		  const basis = typeof o["basis"] === "string" ? o["basis"] : "";
		  const level = typeof o["level"] === "string" ? o["level"] : "unknown";
		  const plan = obj(o["plan"]);
		  const stepsRaw = plan !== null && Array.isArray(plan["steps"]) ? plan["steps"] : [];
		  const steps = [];
		  for (const s of stepsRaw) {
		    const st = obj(s);
		    if (st === null) continue;
		    const title = typeof st["title"] === "string" ? st["title"] : "";
		    if (title === "") continue;
		    const action = typeof st["action"] === "string" && st["action"] !== "" ? st["action"] : void 0;
		    steps.push({ title, blocked: st["status"] === "blocked", ...action !== void 0 ? { action } : {} });
		  }
		  const blockedCount = typeof plan?.["blockedCount"] === "number" ? plan["blockedCount"] : steps.filter((s) => s.blocked).length;
		  const snapshot = obj(o["snapshot"]);
		  const checksum = snapshot !== null && typeof snapshot["checksum"] === "string" && snapshot["checksum"] !== "" ? snapshot["checksum"] : void 0;
		  const unknowns = Array.isArray(o["unknowns"]) ? o["unknowns"].filter((x) => typeof x === "string") : [];
		  return { trigger, level, basis, steps, blockedCount, ...checksum !== void 0 ? { checksum } : {}, unknowns };
		}
		
		// src/browser-view.ts
		function filterSessions(rows, query) {
		  const q = query.trim().toLowerCase();
		  if (q === "") return rows;
		  return rows.filter(
		    (r) => r.title.toLowerCase().includes(q) || r.cwd.toLowerCase().includes(q) || r.id.toLowerCase().includes(q)
		  );
		}
		function relTime(ts, nowMs, lang) {
		  if (ts === "") return lang === "en" ? "(no time)" : "\uFF08\u65E0\u65F6\u95F4\uFF09";
		  const ms = new Date(ts).getTime();
		  if (!Number.isFinite(ms)) return ts;
		  const diff = nowMs - ms;
		  if (diff < 0) return lang === "en" ? "just now" : "\u521A\u521A";
		  const min = Math.floor(diff / 6e4);
		  if (min < 1) return lang === "en" ? "just now" : "\u521A\u521A";
		  if (min < 60) return lang === "en" ? `${min}m ago` : `${min}\u5206\u949F\u524D`;
		  const h = Math.floor(min / 60);
		  if (h < 24) return lang === "en" ? `${h}h ago` : `${h}\u5C0F\u65F6\u524D`;
		  const d = Math.floor(h / 24);
		  if (d < 30) return lang === "en" ? `${d}d ago` : `${d}\u5929\u524D`;
		  const dt = new Date(ms);
		  const pad = (n) => String(n).padStart(2, "0");
		  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
		}
		function takeoverCommand(provider, id) {
		  return `/resume-${provider} ${id}`;
		}
		function depositTail(lang) {
		  return lang === "en" ? "When the takeover is done, deposit the six-section handoff card into the shared inbox." : "\u63A5\u7BA1\u5B8C\u6210\u540E\uFF0C\u628A\u516D\u6BB5\u4EA4\u63A5\u5361\u5BC4\u5B58\u8FDB\u5171\u4EAB\u6536\u4EF6\u7BB1\u3002";
		}
		var OUTBOUND_TARGETS = [
		  "any",
		  ...PROVIDERS.filter((p) => p.outboundEligible).map((p) => p.name)
		];
		var OUTBOUND_LABELS = {
		  any: { zh: "\u4EFB\u610F agent", en: "Any agent" },
		  ...Object.fromEntries(
		    PROVIDERS.filter((p) => p.outboundEligible).map((p) => [p.name, { zh: p.label, en: p.label }])
		  )
		};
		function outboundCommand(lang, targetLabel) {
		  const head = "/handoff";
		  const receiver = targetLabel !== void 0 && targetLabel !== "" && targetLabel !== "any" ? lang === "en" ? `Receiver: ${targetLabel}. ` : `\u63A5\u6536\u65B9\uFF1A${targetLabel}\u3002` : "";
		  const tail = lang === "en" ? `${receiver}When the deposit is done, tell me the card id.` : `${receiver}\u5BC4\u5B58\u5B8C\u6210\u540E\uFF0C\u628A\u5361\u7247\u7F16\u53F7\u53D1\u7ED9\u6211\u3002`;
		  return `${head}
		${tail}`;
		}
		function pickupCommand(target, id, lang) {
		  const card = `~/.handoff/pending/${id}.md`;
		  const zhSentence = `\u8BFB ${card}\uFF0C\u6309\u5361\u63A5\u624B\u3002`;
		  const enSentence = `Read ${card} and continue per the card.`;
		  const sentence = lang === "en" ? enSentence : zhSentence;
		  switch (target) {
		    case "claude":
		      return lang === "en" ? `claude "${enSentence}"` : `claude "${zhSentence}"`;
		    case "codex":
		      return lang === "en" ? `codex "${enSentence}"` : `codex "${zhSentence}"`;
		    case "opencode":
		      return lang === "en" ? `opencode "${enSentence}"` : `opencode "${zhSentence}"`;
		    case "grok":
		      return lang === "en" ? `grok "${enSentence}"` : `grok "${zhSentence}"`;
		    default:
		      return sentence;
		  }
		}
		function humanChars(n) {
		  if (!Number.isFinite(n) || n < 0) return String(n);
		  if (n < 1e3) return String(n);
		  if (n < 1e6) return `${(n / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
		  return `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
		}
		function depositCommand(provider, id, lang) {
		  return takeoverCommand(provider, id) + "\n" + depositTail(lang);
		}
		function shortId(row) {
		  if (row.kind === "file") {
		    const base = row.id.split(/[\\/]/).pop() ?? row.id;
		    return base !== "" ? base : row.id;
		  }
		  return row.id;
		}
		function isSubagentSession(row) {
		  if (row.id.startsWith("sess_subagent_")) return true;
		  if (/^sess_dwf-/.test(row.id)) return true;
		  return /^workflow subagent/i.test(row.title);
		}
		function cwdFacets(rows) {
		  const freq = /* @__PURE__ */ new Map();
		  for (const r of rows) {
		    const label = r.cwd === "" ? "\u2014" : r.cwd.split(/[\\/]/).filter(Boolean).pop() ?? r.cwd;
		    const hit = freq.get(r.cwd);
		    if (hit !== void 0) hit.count += 1;
		    else freq.set(r.cwd, { label, count: 1 });
		  }
		  return [...freq.entries()].map(([cwd, v]) => ({ cwd, label: v.label, count: v.count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
		}
		function filterByCwd(rows, cwd) {
		  if (cwd === null) return rows;
		  return rows.filter((r) => r.cwd === cwd);
		}
		var PROJECT_PALETTE = [
		  { hex: "#818cf8", rgb: "129,140,248" },
		  // indigo
		  { hex: "#38bdf8", rgb: "56,189,248" },
		  // sky
		  { hex: "#34d399", rgb: "52,211,153" },
		  // emerald
		  { hex: "#fbbf24", rgb: "251,191,36" },
		  // amber
		  { hex: "#fb7185", rgb: "251,113,133" },
		  // rose
		  { hex: "#a78bfa", rgb: "167,139,250" },
		  // violet
		  { hex: "#22d3ee", rgb: "34,211,238" },
		  // cyan
		  { hex: "#fb923c", rgb: "251,146,60" },
		  // orange
		  { hex: "#a3e635", rgb: "163,230,53" },
		  // lime
		  { hex: "#e879f9", rgb: "232,121,249" }
		  // fuchsia
		];
		var PROJECT_NEUTRAL = { hex: "#94a3b8", rgb: "148,163,184" };
		function projectColor(cwd) {
		  if (cwd === "") return PROJECT_NEUTRAL;
		  let h = 2166136261;
		  for (let i = 0; i < cwd.length; i++) {
		    h ^= cwd.charCodeAt(i);
		    h = Math.imul(h, 16777619);
		  }
		  return PROJECT_PALETTE[(h >>> 0) % PROJECT_PALETTE.length] ?? PROJECT_NEUTRAL;
		}
		function uiNavigatorOf(ctx) {
		  return (sessionId) => {
		    try {
		      const nav = ctx.get?.("uiWorkspace");
		      if (nav === null || typeof nav !== "object") return false;
		      if (typeof nav.openSession !== "function") return false;
		      nav.openSession(sessionId);
		      return true;
		    } catch {
		      return false;
		    }
		  };
		}
		
		// src/rescue-report.ts
		var SIX_KEYS = ["goal", "files", "done", "remaining", "stopped", "warnings"];
		var PLAN_IDS = ["clone", "checkout", "apply", "test"];
		function escHtml(v) {
		  if (v === null || v === void 0) return "";
		  let s;
		  try {
		    s = typeof v === "string" ? v : String(v);
		  } catch {
		    return "";
		  }
		  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
		}
		function sanitizeRescueText(v, max = 300) {
		  if (typeof v !== "string") return "";
		  const cleaned = v.replace(/[\x00-\x1F\x7F-\x9F]/g, " ").replace(/\s+/g, " ").trim();
		  return cleaned.length > max ? cleaned.slice(0, max) : cleaned;
		}
		function isObj(v) {
		  return v !== null && typeof v === "object" && !Array.isArray(v);
		}
		function readKey(o, key) {
		  try {
		    return o[key];
		  } catch {
		    return void 0;
		  }
		}
		function finiteNonNeg(v) {
		  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : void 0;
		}
		function isHex64(v) {
		  const s = sanitizeRescueText(v, 64);
		  return /^[0-9a-f]{64}$/i.test(s) ? s : void 0;
		}
		function fmtNum(n) {
		  if (!Number.isFinite(n)) return "";
		  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
		}
		function fmtPercent(r) {
		  const p = r * 100;
		  if (!Number.isFinite(p)) return "";
		  return `${p.toFixed(1).replace(/\.0$/, "")}%`;
		}
		function shortHash(s) {
		  return `${s.slice(0, 12)}\u2026`;
		}
		var ZH = {
		  title: "\u{1F6DF} \u62A2\u6551\u62A5\u544A",
		  waterline: "\u62A2\u6551\u524D\u6C34\u4F4D\uFF08\u7EA2\u706F\u8BC1\u636E\uFF09",
		  six: "\u62A2\u51FA\u7684\u516D\u6BB5\uFF08\u4ECE\u4E8B\u4EF6\u6D41\u9010\u884C\u635E\u51FA\uFF0C\u975E AI \u6458\u8981\uFF09",
		  elapsed: "\u8017\u65F6",
		  verify: "\u7B7E\u540D / \u6821\u9A8C\u72B6\u6001",
		  plan: "\u6062\u590D\u56DB\u6B65\u6307\u5F15",
		  diff: "\u5BF9\u8D26\u8BF4\u660E",
		  boundary: "\u4EC5\u6551\u5728\u573A\u4F1A\u8BDD\uFF1B\u5BBF\u4E3B\u91CD\u542F/\u4F1A\u8BDD\u5173\u95ED\u62A2\u4E0D\u51FA",
		  notMeasured: "\u672A\u8BA1\u65F6",
		  notObtained: "\u672A\u53D6\u5F97",
		  notCompared: "\u672A\u6BD4\u5BF9",
		  uiTiming: "UI \u8BA1\u65F6\uFF0C\u975E\u670D\u52A1\u7AEF\u6307\u6807",
		  srcPrefix: "\u6765\u6E90\uFF1A",
		  srcNone: "usage / window / \u6BD4\u7387\u5747\u4E0D\u53EF\u5F97\uFF0C\u4E0D\u7F16\u9020",
		  explicitRatio: "\u5FEB\u7167\u6BD4\u7387\u4E3A\u8C03\u7528\u65B9\u5982\u5B9E\u7ED9\u51FA\uFF08\u65E0 usage/window \u539F\u59CB\u91CF\uFF0C\u4E0D\u53CD\u63A8\uFF09",
		  sixLabels: { goal: "\u76EE\u6807", files: "\u6D89\u53CA\u6587\u4EF6", done: "\u5DF2\u5B8C\u6210", remaining: "\u5269\u4F59", stopped: "\u5361\u5728\u54EA", warnings: "\u8B66\u544A" },
		  stepTitles: { clone: "\u514B\u9686\u4ED3\u5E93", checkout: "\u68C0\u51FA\u57FA\u7EBF", apply: "\u5E94\u7528\u4EA4\u63A5\u5361", test: "\u6821\u9A8C\u6062\u590D\u7ED3\u679C" },
		  matchYes: "\u4E00\u81F4",
		  matchNo: "\u4E0D\u4E00\u81F4",
		  noHash: "\u672A\u63D0\u4F9B\u53EF\u6838\u5BF9\u6821\u9A8C\u503C\uFF1A\u672A\u6BD4\u5BF9\uFF0C\u672A\u7F16\u9020\u54C8\u5E0C",
		  stepsDataOnly: "\u6B65\u9AA4\u4EC5\u5C55\u793A\uFF0C\u4E0D\u6267\u884C\uFF08\u547D\u4EE4\u4E32\u662F\u6570\u636E\u4E0D\u662F\u6307\u4EE4\uFF09",
		  stepMissing: "\u672A\u63D0\u4F9B\u6307\u5F15\uFF08\u65E0 buildRecoveryPlan \u6570\u636E\uFF09",
		  ready: "\u9F50\u5907",
		  blocked: "\u53D7\u963B\uFF08\u7F3A\u5B57\u6BB5\u4E0D\u7F16\u9020\uFF09",
		  warningsLabel: "\u975E\u4E22\u5931\u7C7B\u5F02\u5E38",
		  lostLabel: "\u4E22\u5931 / \u7F3A\u5E2D",
		  crossMachine: "\u8DE8\u673A\u6062\u590D\u5BF9\u6BD4\uFF08\u975E\u62A2\u51FA\u6210\u6548\uFF09",
		  deltaNote: "\u6CE8\uFF1A\u6C34\u4F4D\u5DEE\u503C\uFF08ratioDelta\uFF09\u6765\u81EA\u4E24\u4EFD\u5FEB\u7167\u4E4B\u95F4\u7684\u8DE8\u673A\u6062\u590D\u5BF9\u6BD4\uFF0C\u4E0D\u662F\u672C\u6B21\u62A2\u51FA\u7684\u6210\u6548\uFF0C\u4E5F\u4E0D\u4EE3\u8868\u6C34\u4F4D\u56E0\u62A2\u51FA\u800C\u4E0B\u964D\uFF1B\u62A2\u6551\u524D\u6C34\u4F4D\u4EC5\u662F\u7EA2\u706F\u8BC1\u636E\u3002",
		  idLabel: "\u5361",
		  syncedLabel: "\u540C\u6B65",
		  syncOk: "\u5DF2\u540C\u6B65",
		  syncFail: "\u540C\u6B65\u5931\u8D25",
		  emptyState: "\u62A5\u544A\u6570\u636E\u4E0D\u53EF\u5F97\uFF0C\u4EE5\u4E0B\u4E3A\u8BDA\u5B9E\u5360\u4F4D\uFF08\u4E0D\u7F16\u9020\uFF09"
		};
		var EN = {
		  title: "\u{1F6DF} Rescue report",
		  waterline: "Waterline before rescue (red-light evidence)",
		  six: "Six rescued sections (lifted row by row from the event stream, not an AI summary)",
		  elapsed: "Elapsed",
		  verify: "Signature / verification",
		  plan: "Four recovery steps",
		  diff: "Reconciliation note",
		  boundary: "Only live in-session rescue; a host restart or a closed session cannot be rescued.",
		  notMeasured: "Not timed",
		  notObtained: "Not obtained",
		  notCompared: "Not compared",
		  uiTiming: "UI clock only, not a server metric",
		  srcPrefix: "Source:",
		  srcNone: "usage / window / ratio all unavailable; nothing fabricated",
		  explicitRatio: "Ratio was supplied explicitly by the caller (no raw usage/window; nothing back-derived)",
		  sixLabels: { goal: "Goal", files: "Files", done: "Done", remaining: "Remaining", stopped: "Blocked at", warnings: "Warnings" },
		  stepTitles: { clone: "Clone repo", checkout: "Check out baseline", apply: "Apply handoff card", test: "Verify recovery" },
		  matchYes: "Match",
		  matchNo: "Mismatch",
		  noHash: "No verifiable checksum supplied: not compared, no hash fabricated",
		  stepsDataOnly: "Steps are display-only data; nothing is executed (command strings are data, not instructions)",
		  stepMissing: "No guidance supplied (no buildRecoveryPlan data)",
		  ready: "ready",
		  blocked: "blocked (no fabrication of missing fields)",
		  warningsLabel: "Non-loss anomalies",
		  lostLabel: "Lost / missing",
		  crossMachine: "Cross-machine recovery comparison (not a rescue outcome)",
		  deltaNote: "Note: the waterline delta (ratioDelta) is a comparison between two snapshots across machines. It is not an outcome of this rescue and does not mean the waterline dropped because of the rescue; the pre-rescue waterline is only red-light evidence.",
		  idLabel: "Card",
		  syncedLabel: "Sync",
		  syncOk: "synced",
		  syncFail: "sync failed",
		  emptyState: "Report data unavailable; honest placeholders shown (nothing fabricated)"
		};
		function labelsOf(lang) {
		  return lang === "en" ? EN : ZH;
		}
		function langOf(opts) {
		  try {
		    return readKey(isObj(opts) ? opts : {}, "lang") === "en" ? "en" : "zh";
		  } catch {
		    return "zh";
		  }
		}
		function emptyDiff() {
		  return { ok: false, warnings: [], lost: [], checksum: {}, waterline: {}, hasDelta: false };
		}
		function parseRescueDiff(diff) {
		  try {
		    let src = diff;
		    if (isObj(src)) {
		      const ok = readKey(src, "ok");
		      if (ok === false) return emptyDiff();
		      const inner = readKey(src, "diff");
		      if (isObj(inner)) src = inner;
		      else if (ok === true) return emptyDiff();
		    }
		    if (!isObj(src)) return emptyDiff();
		    const stringsOf = (v) => Array.isArray(v) ? v.map((x) => sanitizeRescueText(x)).filter((s) => s !== "") : [];
		    const warnings = stringsOf(readKey(src, "warnings"));
		    const lost = stringsOf(readKey(src, "lost"));
		    const c0 = readKey(src, "checksum");
		    const c = isObj(c0) ? c0 : {};
		    const checksum = {};
		    const before = isHex64(readKey(c, "before"));
		    const after = isHex64(readKey(c, "after"));
		    if (before !== void 0) checksum.before = before;
		    if (after !== void 0) checksum.after = after;
		    const match = readKey(c, "match");
		    if (typeof match === "boolean") checksum.match = match;
		    const beforeValid = readKey(c, "beforeValid");
		    if (typeof beforeValid === "boolean") checksum.beforeValid = beforeValid;
		    const afterValid = readKey(c, "afterValid");
		    if (typeof afterValid === "boolean") checksum.afterValid = afterValid;
		    const w0 = readKey(src, "waterline");
		    const w = isObj(w0) ? w0 : {};
		    const waterline = {};
		    for (const key of ["beforeRatio", "afterRatio", "ratioDelta", "beforeTotal", "afterTotal", "totalDelta", "beforeWindow", "afterWindow"]) {
		      const n = finiteNonNeg(readKey(w, key));
		      if (n !== void 0) waterline[key] = n;
		    }
		    const rawDelta = readKey(w, "ratioDelta");
		    if (waterline.ratioDelta === void 0 && typeof rawDelta === "number" && Number.isFinite(rawDelta)) {
		      waterline.ratioDelta = rawDelta;
		    }
		    const rawTotalDelta = readKey(w, "totalDelta");
		    if (waterline.totalDelta === void 0 && typeof rawTotalDelta === "number" && Number.isFinite(rawTotalDelta)) {
		      waterline.totalDelta = rawTotalDelta;
		    }
		    return {
		      ok: true,
		      warnings,
		      lost,
		      checksum,
		      waterline,
		      hasDelta: waterline.ratioDelta !== void 0 || waterline.totalDelta !== void 0
		    };
		  } catch {
		    return emptyDiff();
		  }
		}
		function readWaterline(snapshot) {
		  const s = isObj(snapshot) ? snapshot : {};
		  const w0 = readKey(s, "waterline");
		  const w = isObj(w0) ? w0 : {};
		  const u0 = readKey(w, "usage");
		  const u = isObj(u0) ? u0 : {};
		  let total = finiteNonNeg(readKey(u, "totalTokens"));
		  if (total === void 0) {
		    const parts = ["inputTokens", "cacheReadTokens", "cacheWriteTokens", "outputTokens"].map((k) => finiteNonNeg(readKey(u, k))).filter((n) => n !== void 0);
		    if (parts.length > 0) total = parts.reduce((a, b) => a + b, 0);
		  }
		  const window2 = finiteNonNeg(readKey(w, "window"));
		  const ratio = finiteNonNeg(readKey(w, "ratio"));
		  const rawMissing = readKey(s, "missing");
		  const missing = Array.isArray(rawMissing) ? rawMissing.map((x) => sanitizeRescueText(x)).filter((x) => x !== "").slice(0, 6) : [];
		  if (total !== void 0 && window2 !== void 0 && window2 > 0) {
		    return { kind: "derived", total, window: window2, ratio: total / window2, missing };
		  }
		  if (ratio !== void 0) return { kind: "explicit", ratio, missing };
		  return { kind: "missing", missing };
		}
		function waterlineView(info, t) {
		  if (info.kind === "derived" && info.ratio !== void 0 && info.total !== void 0 && info.window !== void 0) {
		    return {
		      value: fmtPercent(info.ratio),
		      source: `${t.srcPrefix} usage ${fmtNum(info.total)} \xF7 window ${fmtNum(info.window)}`
		    };
		  }
		  if (info.kind === "explicit" && info.ratio !== void 0) {
		    return { value: fmtPercent(info.ratio), source: `${t.srcPrefix} ${t.explicitRatio}` };
		  }
		  return { value: t.notObtained, source: `${t.srcPrefix} ${t.srcNone}` };
		}
		function readSix(opts) {
		  const out = { goal: "", files: "", done: "", remaining: "", stopped: "", warnings: "" };
		  let src = readKey(opts, "sections");
		  if (!isObj(src) && !Array.isArray(src)) {
		    const preview = readKey(opts, "preview");
		    if (isObj(preview)) {
		      src = readKey(preview, "sections");
		      if (!isObj(src) && !Array.isArray(src)) src = preview;
		    }
		  }
		  if (!isObj(src) && !Array.isArray(src)) src = opts;
		  if (Array.isArray(src)) {
		    for (const entry of src) {
		      const e = isObj(entry) ? entry : {};
		      const key = sanitizeRescueText(readKey(e, "key") ?? readKey(e, "id") ?? readKey(e, "field"), 40);
		      const val = sanitizeRescueText(readKey(e, "value") ?? readKey(e, "text") ?? readKey(e, "content"));
		      if (SIX_KEYS.includes(key) && val !== "") {
		        out[key] = val;
		      }
		    }
		    return out;
		  }
		  if (isObj(src)) {
		    for (const k of SIX_KEYS) out[k] = sanitizeRescueText(readKey(src, k));
		  }
		  return out;
		}
		function readPlan(raw, t) {
		  let src = raw;
		  if (isObj(src)) {
		    if (readKey(src, "ok") === false) src = void 0;
		    else {
		      const inner = readKey(src, "plan");
		      if (isObj(inner)) src = inner;
		    }
		  }
		  const found = /* @__PURE__ */ new Map();
		  if (isObj(src)) {
		    const steps = readKey(src, "steps");
		    if (Array.isArray(steps)) {
		      for (const item of steps) {
		        const s = isObj(item) ? item : {};
		        const id = sanitizeRescueText(readKey(s, "id"), 20);
		        if (!PLAN_IDS.includes(id)) continue;
		        const rawStatus = readKey(s, "status");
		        const status = rawStatus === "ready" ? "ready" : rawStatus === "blocked" ? "blocked" : "none";
		        const action = sanitizeRescueText(readKey(s, "action"), 300);
		        const title = sanitizeRescueText(readKey(s, "title"), 80) || t.stepTitles[id];
		        found.set(id, {
		          id,
		          title,
		          status,
		          note: sanitizeRescueText(readKey(s, "note"), 300),
		          ...status === "ready" && action !== "" ? { action } : {}
		        });
		      }
		    }
		  }
		  return PLAN_IDS.map(
		    (id) => found.get(id) ?? { id, title: t.stepTitles[id], status: "none", note: t.stepMissing }
		  );
		}
		var STYLE = '<style class="rescue-report-style">.rescue-report{font-variant-numeric:tabular-nums}.rescue-report .rescue-six-row{opacity:0;transform:translateY(4px);animation:rescue-land .16s cubic-bezier(.4,0,.2,1) forwards;animation-delay:calc(var(--rescue-i,0)*55ms)}@keyframes rescue-land{to{opacity:1;transform:none}}.rescue-report .rescue-boundary{color:var(--tk-dim);border-top:1px solid var(--tk-line)}.rescue-report .rescue-warn{color:var(--tk-warn)}.rescue-report .rescue-err{color:var(--tk-err)}.rescue-report .rescue-ok{color:var(--tk-ok)}</style>';
		function section(key, title, inner) {
		  return `<section class="v3-group rescue-section" data-section="${escHtml(key)}"><h4>${escHtml(title)}</h4>${inner}</section>`;
		}
		function listHtml(items, cls) {
		  if (items.length === 0) return "";
		  return `<ul class="${escHtml(cls)}">${items.map((s) => `<li>${escHtml(s)}</li>`).join("")}</ul>`;
		}
		function placeholderHtml(lang) {
		  const t = labelsOf(lang);
		  return `<div class="v3-panel rescue-report" data-bt-rescue-report="1" data-v3="rescue-report-fallback" data-lang="${lang}"><div class="v3-empty">${escHtml(t.emptyState)}</div><div class="rescue-waterline">${escHtml(t.notObtained)}</div><div>${escHtml(t.notMeasured)}</div><div>${escHtml(t.notCompared)}</div><div class="rescue-boundary">${escHtml(t.boundary)}</div></div>`;
		}
		function renderRescueReport(snapshot, diff, opts) {
		  const lang = langOf(opts);
		  const t = labelsOf(lang);
		  if (!isObj(snapshot) && !isObj(diff) && !isObj(opts)) return placeholderHtml(lang);
		  try {
		    const o = isObj(opts) ? opts : {};
		    const parsed = parseRescueDiff(diff);
		    const wl = readWaterline(snapshot);
		    const wv = waterlineView(wl, t);
		    const six = readSix(o);
		    const steps = readPlan(readKey(o, "plan"), t);
		    const elapsed = finiteNonNeg(readKey(o, "elapsedMs"));
		    const id = sanitizeRescueText(readKey(o, "id"), 60);
		    const synced = readKey(o, "synced");
		    const syncError = sanitizeRescueText(readKey(o, "syncError"), 160);
		    const parts = [];
		    parts.push(STYLE);
		    parts.push(
		      `<div class="v3-panel rescue-report" data-bt-rescue-report="1" data-v3="rescue-report" data-lang="${lang}">`
		    );
		    parts.push(`<div class="rescue-report-head"><strong>${escHtml(t.title)}</strong>${id !== "" ? ` \xB7 ${escHtml(t.idLabel)} ${escHtml(id)}` : ""}</div>`);
		    const waterMissing = wl.missing.length > 0 ? `<div class="v3-meta">${wl.missing.map((m) => escHtml(m)).join("\uFF1B")}</div>` : "";
		    parts.push(section(
		      "waterline",
		      t.waterline,
		      `<div class="rescue-waterline" data-ratio>${escHtml(wv.value)}</div><div class="v3-meta">${escHtml(wv.source)}</div>${waterMissing}`
		    ));
		    parts.push(section(
		      "six",
		      t.six,
		      `<ol class="rescue-six">${SIX_KEYS.map(
		        (k, i) => `<li class="rescue-six-row" data-key="${k}" style="--rescue-i:${i}"><span class="rescue-six-label">${escHtml(t.sixLabels[k])}</span><span class="rescue-six-val">${escHtml(six[k])}</span></li>`
		      ).join("")}</ol>`
		    ));
		    parts.push(section(
		      "elapsed",
		      t.elapsed,
		      `<div class="rescue-elapsed">${elapsed !== void 0 ? `${escHtml(fmtNum(elapsed))} ms` : escHtml(t.notMeasured)} \xB7 ${escHtml(t.uiTiming)}</div>`
		    ));
		    const snapHash = isHex64(readKey(isObj(snapshot) ? snapshot : {}, "checksum"));
		    const hashes = [];
		    if (snapHash !== void 0) hashes.push(`snapshot ${shortHash(snapHash)}`);
		    if (parsed.checksum.before !== void 0) hashes.push(`before ${shortHash(parsed.checksum.before)}`);
		    if (parsed.checksum.after !== void 0) hashes.push(`after ${shortHash(parsed.checksum.after)}`);
		    const match = parsed.checksum.match;
		    const verifyStatus = match === true ? t.matchYes : match === false ? t.matchNo : t.notCompared;
		    const verifyCls = match === true ? "rescue-ok" : match === false ? "rescue-err" : "";
		    const syncLine = typeof synced === "boolean" ? `<div class="v3-meta">${escHtml(t.syncedLabel)}\uFF1A${synced ? escHtml(t.syncOk) : `${escHtml(t.syncFail)}${syncError !== "" ? ` ${escHtml(syncError)}` : ""}`}</div>` : "";
		    parts.push(section(
		      "verify",
		      t.verify,
		      `<div class="rescue-verify ${verifyCls}" data-verify>${escHtml(verifyStatus)}</div><div class="v3-meta">${escHtml(hashes.length > 0 ? hashes.join(" \xB7 ") : t.noHash)}</div>${syncLine}`
		    ));
		    const stepsHtml = steps.map((st) => {
		      const statusText = st.status === "ready" ? t.ready : st.status === "blocked" ? t.blocked : t.stepMissing;
		      const cls = st.status === "blocked" ? "rescue-warn" : st.status === "none" ? "" : "rescue-ok";
		      return `<li class="rescue-step" data-step="${st.id}" data-status="${st.status}"><strong>${escHtml(st.title)}</strong> <span class="${cls}">${escHtml(statusText)}</span><div class="v3-meta">${escHtml(st.note)}</div>` + (st.action !== void 0 ? `<code class="rescue-action">${escHtml(st.action)}</code>` : "") + `</li>`;
		    }).join("");
		    parts.push(section(
		      "plan",
		      t.plan,
		      `<ul class="rescue-steps">${stepsHtml}</ul><div class="v3-meta">${escHtml(t.stepsDataOnly)}</div>`
		    ));
		    const deltaBits = [];
		    if (parsed.waterline.ratioDelta !== void 0) deltaBits.push(`ratioDelta ${fmtNum(parsed.waterline.ratioDelta)}`);
		    if (parsed.waterline.totalDelta !== void 0) deltaBits.push(`totalDelta ${fmtNum(parsed.waterline.totalDelta)}`);
		    const deltaHtml = parsed.hasDelta ? `<div class="rescue-delta"><span class="rescue-warn">${escHtml(t.crossMachine)}</span>\uFF1A${escHtml(deltaBits.join(" \xB7 "))}</div>` : "";
		    parts.push(section(
		      "diff",
		      t.diff,
		      listHtml(parsed.warnings, "rescue-warn-list") + listHtml(parsed.lost, "rescue-lost-list") + deltaHtml + `<div class="rescue-delta-note">${escHtml(t.deltaNote)}</div>`
		    ));
		    parts.push(`<div class="rescue-boundary">${escHtml(t.boundary)}</div>`);
		    parts.push("</div>");
		    return parts.join("");
		  } catch {
		    return placeholderHtml(lang);
		  }
		}
		
		// src/client.ts
		var tCache = /* @__PURE__ */ new WeakMap();
		function resolveLocale(ctx) {
		  try {
		    const l = ctx.locale;
		    return l !== null && typeof l === "object" ? l : void 0;
		  } catch {
		    return void 0;
		  }
		}
		function makeT(ctx) {
		  const hit = tCache.get(ctx);
		  if (hit !== void 0) return hit;
		  const locale = resolveLocale(ctx);
		  let t;
		  if (locale !== void 0 && typeof locale.register === "function" && typeof locale.bind === "function") {
		    try {
		      locale.register(NS, "zh", DICTS.zh);
		      locale.register(NS, "en", DICTS.en);
		      t = locale.bind(NS);
		    } catch (e) {
		      console.warn("[dsh-takeover] locale register/bind \u5931\u8D25\uFF0C\u56DE\u9000\u9759\u6001\u8BCD\u5178\uFF1A", e);
		      t = (key, params) => interpolate(DICTS.zh[String(key)] ?? String(key), params);
		    }
		  } else {
		    t = (key, params) => interpolate(DICTS.zh[String(key)] ?? String(key), params);
		  }
		  tCache.set(ctx, t);
		  return t;
		}
		function langOf2(locale) {
		  try {
		    return locale?.getLocale().active === "en" ? "en" : "zh";
		  } catch {
		    return "zh";
		  }
		}
		function themeVars(forceDark = false) {
		  let dark = true;
		  try {
		    if (forceDark) return darkVars();
		    let bg = getComputedStyle(document.body).backgroundColor;
		    if (bg === "" || /rgba?\([^)]*\/\s*0\s*\)/.test(bg) || bg === "transparent") {
		      bg = getComputedStyle(document.documentElement).backgroundColor;
		    }
		    const modern = /^(oklch|oklab|lab|lch)\(\s*([\d.]+)(%?)/.exec(bg);
		    if (modern) {
		      const l = Number(modern[2]) * (modern[3] === "%" ? 0.01 : 1);
		      dark = l <= 0.5;
		    } else {
		      const m = bg.match(/\d+/g);
		      if (m && m.length >= 3) {
		        const [r = 0, g = 0, b = 0] = m.map(Number);
		        dark = (0.299 * r + 0.587 * g + 0.114 * b) / 255 <= 0.5;
		      }
		    }
		  } catch {
		  }
		  return dark ? darkVars() : {
		    "--bt-a-text": "#4f46e5",
		    "--bt-mut": "rgba(30,41,59,.72)",
		    "--bt-ok": "#15803d",
		    "--bt-warn": "#b45309",
		    "--bt-err": "#d93025",
		    "--bt-card": "rgba(15,23,42,.04)",
		    "--bt-line": "rgba(15,23,42,.12)",
		    "--bt-id": "rgba(30,41,59,.55)",
		    "--bt-inset": "inset 0 1px 0 rgba(255,255,255,.7)",
		    // 壳层亮轴：白阶渐变
		    "--bt-shell-bg": "linear-gradient(180deg, #ffffff, #f4f5f7)",
		    "--bt-shell-border": "rgba(15,23,42,.12)",
		    "--bt-shell-edge": "linear-gradient(90deg, #6366F1, #8B5CF6, #6366F1)"
		  };
		}
		function darkVars() {
		  return {
		    "--bt-a-text": "#c7cdfd",
		    "--bt-mut": "#9aa3b5",
		    "--bt-ok": "#34d399",
		    "--bt-warn": "#fbbf24",
		    "--bt-err": "#fb7185",
		    // 三级表面：canvas（浮层壳/面板自身，不另铺色）→ 卡（透明/极淡底+描边）
		    // → 嵌套面（--bt-card，比卡再抬一档，预览块/输入框/会话行用）
		    "--bt-card": "rgba(255,255,255,.032)",
		    "--bt-line": "rgba(255,255,255,.075)",
		    "--bt-id": "#6b7386",
		    "--bt-hover": "rgba(255,255,255,.055)",
		    // 壳层（浮层模态本体）：近黑画布 + 发光描边——与宿主页立即拉开层次
		    "--bt-shell-bg": "linear-gradient(180deg, #0e0f13, #08090a)",
		    "--bt-shell-border": "rgba(255,255,255,.12)",
		    "--bt-shell-edge": "linear-gradient(90deg, #6366F1, #8B5CF6, #6366F1)",
		    // 顶部 1px 内发光（描边浮现卡的内高光，随明暗轴换色）
		    "--bt-inset": "inset 0 1px 0 rgba(255,255,255,.06)"
		  };
		}
		var inject = ["slots", "locale"];
		var HELP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
		var MEMORY_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>';
		var ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%" role="img" aria-label="dsh-takeover"><defs><linearGradient id="bt-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366F1"/><stop offset="1" stop-color="#8B5CF6"/></linearGradient><linearGradient id="bt-sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".26"/><stop offset=".55" stop-color="#ffffff" stop-opacity="0"/></linearGradient></defs><rect x="2" y="2" width="60" height="60" rx="15" fill="url(#bt-bg)"/><rect x="2" y="2" width="60" height="60" rx="15" fill="url(#bt-sheen)"/><rect x="2.75" y="2.75" width="58.5" height="58.5" rx="14.25" fill="none" stroke="#ffffff" stroke-opacity=".22" stroke-width="1.5"/><g fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 19 L27 32 L15 45"/><path d="M29 19 L41 32 L29 45"/></g><rect x="46.5" y="17" width="6" height="30" rx="3" fill="#ffffff" opacity=".9"/></svg>';
		function providerMark(name) {
		  const m = BRAND_MARKS[name];
		  return m ?? null;
		}
		function FolderIcon({ color, size = 13 }) {
		  return (0, import_react.createElement)(
		    "svg",
		    {
		      viewBox: "0 0 16 16",
		      width: size,
		      height: size,
		      "aria-hidden": true,
		      style: { flex: "none", display: "block" }
		    },
		    (0, import_react.createElement)("path", {
		      d: "M1.5 4A1.5 1.5 0 0 1 3 2.5h3.1c.44 0 .86.2 1.14.53l.9 1.07H13A1.5 1.5 0 0 1 14.5 5.6V12A1.5 1.5 0 0 1 13 13.5H3A1.5 1.5 0 0 1 1.5 12V4Z",
		      fill: color
		    })
		  );
		}
		function ProviderIcon({ name, size = 20 }) {
		  const full = BRAND_FULL_SVG[name];
		  if (full !== void 0) {
		    return (0, import_react.createElement)("span", {
		      className: "bt-icon bt-icon-full",
		      style: { width: size, height: size },
		      title: PROVIDER_LABEL[name] ?? name,
		      dangerouslySetInnerHTML: { __html: full }
		    });
		  }
		  const mark = providerMark(name);
		  if (mark === null) {
		    return (0, import_react.createElement)("span", {
		      className: "bt-icon",
		      style: { background: "linear-gradient(135deg, #6366F1, #8B5CF6)", width: size, height: size },
		      title: PROVIDER_LABEL[name] ?? name,
		      dangerouslySetInnerHTML: { __html: '<svg viewBox="0 0 64 64" width="100%" height="100%"><g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 19 L27 32 L15 45"/><path d="M29 19 L41 32 L29 45"/></g></svg>' }
		    });
		  }
		  return (0, import_react.createElement)(
		    "span",
		    {
		      className: "bt-icon",
		      style: { background: mark.tile, width: size, height: size },
		      title: PROVIDER_LABEL[name] ?? name
		    },
		    (0, import_react.createElement)(
		      "svg",
		      { viewBox: mark.viewBox, width: Math.round(size * 0.64), height: Math.round(size * 0.64), "aria-hidden": true },
		      ...mark.paths.map((p, i) => (0, import_react.createElement)("path", { key: i, d: p.d, fill: p.fill }))
		    )
		  );
		}
		var TK_TOKENS = {
		  // canvas：近黑画布 + 顶部品牌径向辉光（§2）；壳与内嵌工作台共用一份背景
		  "--tk-canvas": "#0a0c11",
		  "--tk-canvas-bg": "radial-gradient(900px 340px at 22% -8%, rgba(99,102,241,.16), transparent 60%), radial-gradient(700px 300px at 90% -12%, rgba(167,139,250,.10), transparent 60%), var(--tk-canvas)",
		  // surface 两级 + 导航轨微底
		  "--tk-surface": "rgba(255,255,255,.032)",
		  "--tk-surface-2": "rgba(255,255,255,.055)",
		  "--tk-rail": "rgba(255,255,255,.018)",
		  // line 两级
		  "--tk-line": "rgba(255,255,255,.075)",
		  "--tk-line-2": "rgba(255,255,255,.13)",
		  // text 三级
		  "--tk-text": "#e7eaf2",
		  "--tk-mut": "#9aa3b5",
		  "--tk-dim": "#6b7386",
		  // 唯一 accent 渐变（§2：logo/主按钮/导航选中/win 顶条）+ 选中态文字/软底
		  "--tk-a": "#818cf8",
		  "--tk-a2": "#a78bfa",
		  "--tk-a-text": "#c7cdfd",
		  "--tk-a-soft": "rgba(129,140,248,.14)",
		  "--tk-a-line": "rgba(129,140,248,.5)",
		  "--tk-grad": "linear-gradient(135deg, #6366F1, #8B5CF6)",
		  "--tk-edge-grad": "linear-gradient(90deg, #6366F1, #a78bfa, #6366F1)",
		  // 渐变上的文字/滑块色（§2 on-accent）——规则里不再写 #fff
		  "--tk-on-accent": "#fff",
		  // 品牌辉光投影闭集（§2/§6）：glow = logo + primary 按钮；glow-ctl = 选中页签等紧凑控件
		  "--tk-glow": "0 4px 14px rgba(99,102,241,.4)",
		  "--tk-glow-ctl": "0 2px 10px rgba(99,102,241,.3)",
		  // 状态三色（闭集，§2）
		  "--tk-ok": "#34d399",
		  "--tk-warn": "#fbbf24",
		  "--tk-err": "#fb7185",
		  // 状态底纹/描边（§4 pill；0.27 功能13 回执横幅同源）——tint 只在这里定义一次，
		  // err 与 ok/warn 同法成对补齐（三色闭集各自的底纹/描边，横幅组件零裸色）
		  "--tk-ok-soft": "rgba(52,211,153,.1)",
		  "--tk-ok-line": "rgba(52,211,153,.3)",
		  "--tk-warn-soft": "rgba(251,191,36,.1)",
		  "--tk-warn-line": "rgba(251,191,36,.3)",
		  "--tk-err-soft": "rgba(251,113,133,.1)",
		  "--tk-err-line": "rgba(251,113,133,.3)",
		  // 唯一投影：浮层本体（§6）
		  "--tk-shadow": "0 24px 70px rgba(0,0,0,.5)"
		};
		var TK_DECLS = Object.entries(TK_TOKENS).map(([k, v]) => `${k}: ${v};`).join(" ");
		var NAV_ICONS = {
		  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
		  browser: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19.07 4.93A10 10 0 0 0 6.99 3.34"/><path d="M4 6h.01"/><path d="M2.29 9.62A10 10 0 1 0 21.31 8.35"/><path d="M16.24 7.76A6 6 0 1 0 8.23 16.67"/><path d="M12 18h.01"/><path d="M17.99 11.66A6 6 0 0 1 15.77 16.67"/><circle cx="12" cy="12" r="2"/><path d="m13.41 10.59 5.66-5.66"/></svg>',
		  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.714 3.048a.498.498 0 0 0-.683.627l2.843 7.627a2 2 0 0 1 0 1.396l-2.842 7.627a.498.498 0 0 0 .682.627l18-8.5a.5.5 0 0 0 0-.904z"/><path d="M6 12h16"/></svg>',
		  memory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>'
		};
		var CSS = `
		.bt-panel { display: flex; flex-direction: column; gap: 16px; padding: 4px 0 10px;
		  container-type: inline-size;
		  --bt-a: var(--accent, #6366f1); --bt-ok: #15803d; --bt-warn: #b45309; --bt-err: #d93025;
		  --bt-line: var(--border, rgba(127,127,127,.2)); --bt-mut: rgba(30,41,59,.72); --bt-pulse-dur: 1.2s;
		  --bt-card: var(--bg, rgba(127,127,127,.05)); --bt-hover: rgba(127,127,127,.07);
		  --bt-shadow: 0 1px 2px rgba(16,24,40,.05), 0 12px 32px -18px rgba(16,24,40,.16);
		  /* \u52A8\u6548 token\uFF1A\u5168\u5957 transition/animation \u53EA\u5403\u8FD9\u4E24\u4E2A\u503C\uFF08D \u6279\u6536\u655B\uFF0C\u4E0D\u518D\u96F6\u6563\u8C03\u53C2\uFF09 */
		  --bt-ease: cubic-bezier(.4,0,.2,1); --bt-dur: 160ms;
		  /* \u9876\u90E8 1px \u5185\u53D1\u5149\uFF08\u660E\u8F74\u9ED8\u8BA4\uFF1B\u6697\u8F74\u7531 themeVars \u6309 body \u4EAE\u5EA6\u8986\u5199\uFF09 */
		  --bt-inset: inset 0 1px 0 rgba(255,255,255,.7);
		  /* DESIGN.md \xA72/\xA76 \u8BED\u4E49 token\uFF08\u552F\u4E00\u5B9A\u4E49\u89C1 TK_TOKENS\uFF09 */
		  ${TK_DECLS} }
		/* ===== \u5DE5\u4F5C\u53F0\u91CD\u6392\uFF08DESIGN.md \xA75\uFF09\uFF1A\u5DE6\u5BFC\u822A\u8F68 148px + \u53F3\u4FA7\u5168\u5BBD\u89C6\u56FE\uFF0C\u4E24\u680F\u62FC\u76D8\u5E9F\u9664 ===== */
		/* \u6D6E\u5C42\u6302\u8F7D\uFF08bt-bounded\uFF09\uFF1A\u9762\u677F\u5403\u6EE1\u6D6E\u5C42\u5269\u4F59\u9AD8\u3001\u8D34\u58F3\u96F6\u5185\u8DDD\uFF1B\u6EDA\u52A8\u8D23\u4EFB\u4E0B\u6C89\u5230 .tk-scroll */
		.bt-bounded { flex: 1 1 auto; min-height: 0; overflow: hidden; gap: 0; padding: 0; }
		/* \u5C4F\u5E55\u9605\u8BFB\u5668\u4E13\u7528\uFF08\u6D6E\u5C42\u6807\u9898\uFF1A\u58F3\u5185\u552F\u4E00\u53EF\u89C1\u6587\u5B57\u662F\u5BFC\u822A\u8F68\uFF0Cdialog \u53EF\u53CA\u540D\u8D70\u8FD9\u91CC\uFF09 */
		.tk-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
		.tk-body { display: flex; flex: 1 1 auto; min-height: 0; color: var(--tk-text); }
		/* \u8BBE\u7F6E\u5361\u5185\u5D4C\uFF08\u8001\u5BBF\u4E3B\u964D\u7EA7\uFF0C\u65E0\u6D6E\u5C42\u58F3\uFF09\uFF1A\u5DE5\u4F5C\u53F0\u81EA\u94FA canvas+\u8F89\u5149\uFF0C\u6210\u4E3A\u9875\u5185\u4E00\u5757\u6DF1\u8272\u6307\u6325\u53F0 */
		.bt-panel:not(.bt-bounded) .tk-body { background: var(--tk-canvas-bg); border: 1px solid var(--tk-line);
		  border-radius: 16px; overflow: hidden; min-height: 480px; }
		/* \u5BFC\u822A\u8F68\uFF1A164px\uFF08148 \u4F1A\u622A\u65AD\u300C\u4F1A\u8BDD\u6D4F\u89C8\u5668\u300D\u2014\u2014\u771F\u5BBF\u4E3B\u9A8C\u6536 11-02 \u6293\u7684\uFF09\uFF0Clogo+\u56DB\u89C6\u56FE+\u4E0A\u624B\u6307\u5357+\u7248\u672C\u5FBD\u6807\uFF08\xA74 \u5BFC\u822A\u8F68\u9879 / \xA75 \u5E03\u5C40\uFF09 */
		.tk-rail { width: 164px; flex: none; box-sizing: border-box; border-right: 1px solid var(--tk-line);
		  background: var(--tk-rail); padding: 14px 10px; display: flex; flex-direction: column; gap: 4px; }
		.tk-brand { display: flex; align-items: center; gap: 8px; padding: 4px 8px 14px; min-width: 0; }
		.tk-brand-logo { width: 26px; height: 26px; flex: none; display: block; overflow: hidden; border-radius: 8px;
		  filter: drop-shadow(var(--tk-glow)); }
		.tk-brand-logo svg { display: block; }
		.tk-brand b { font-size: 13px; font-weight: 600; letter-spacing: .01em; color: var(--tk-text); }
		.tk-navitem { display: flex; align-items: center; gap: 9px; width: 100%; box-sizing: border-box;
		  border: 0; background: transparent; color: var(--tk-mut); padding: 9px 10px; border-radius: 9px;
		  font-size: 12.5px; font-weight: 500; font-family: inherit; cursor: pointer; text-align: left;
		  position: relative; transition: background var(--bt-dur) var(--bt-ease), color var(--bt-dur) var(--bt-ease); }
		.tk-navitem:hover { background: var(--tk-surface); color: var(--tk-text); }
		.tk-navitem:focus-visible { outline: 2px solid var(--tk-a); outline-offset: -2px; }
		/* \u952E\u76D8\u8BED\u6CD5\u63D0\u793A\uFF080.27 \u529F\u80FD10\uFF09\uFF1A\u5BFC\u822A\u8F68\u9879\u53F3\u4FA7 mono \u952E\u4F4D\uFF08G \u548C\u5F26\uFF09\uFF0C\u901F\u67E5\u8868\u5728\u6307\u5357\u89C6\u56FE */
		.tk-navkey { margin-left: auto; flex: none; font-size: 10px; font-family: ui-monospace, monospace;
		  color: var(--tk-dim); letter-spacing: .02em; }
		.tk-navitem[aria-pressed="true"] .tk-navkey { color: var(--tk-a-text); }
		/* \u5F85\u53D6\u4EF6\u5361\u9009\u4E2D\u73AF\uFF08J/K \u5149\u6807\uFF09\uFF1Aoutline \u8D70 token\u2014\u2014\u4E0D\u65B0\u589E\u6295\u5F71\uFF08\xA76 \u6295\u5F71\u95ED\u96C6\u4E0D\u7834\uFF09 */
		.bt-pending-cursor { outline: 2px solid var(--tk-a-line); outline-offset: -2px; }
		/* \u58F3\u5C42\u5173\u95ED\u94AE\uFF1A\u53F3\u4E0A\u89D2\u60AC\u6D6E\uFF08\u89C6\u56FE\u5934\u52A8\u4F5C\u8BA9\u51FA\u53F3\u7F18\uFF0C\u89C1 .bt-bounded .tk-head\uFF09 */
		.tk-close { position: absolute; top: 11px; right: 12px; z-index: 2; width: 26px; height: 26px;
		  display: grid; place-items: center; border-radius: 8px; border: 1px solid var(--tk-line-2);
		  background: var(--tk-surface); color: var(--tk-mut); font-size: 12px; font-family: inherit; cursor: pointer;
		  transition: color var(--bt-dur, 160ms) var(--bt-ease, ease), border-color var(--bt-dur, 160ms) var(--bt-ease, ease); }
		.tk-close:hover { color: var(--tk-text); border-color: var(--tk-a-line); }
		.tk-close:focus-visible { outline: 2px solid var(--tk-a); outline-offset: 2px; }
		/* \u9009\u4E2D\u6001\uFF1A\u54C1\u724C\u6E10\u53D8\u5DE6\u7F18\u5149\u6761 + --tk-a-soft \u5E95\uFF08\xA74\uFF09 */
		.tk-navitem[aria-pressed="true"] { background: var(--tk-a-soft); color: var(--tk-a-text); font-weight: 600; }
		.tk-navitem[aria-pressed="true"]::before { content: ''; position: absolute; left: -10px; top: 8px; bottom: 8px;
		  width: 3px; border-radius: 0 3px 3px 0; background: var(--tk-grad); }
		.tk-navitem .tk-ic { width: 15px; height: 15px; flex: none; display: inline-flex; }
		.tk-navitem .tk-ic svg { width: 15px; height: 15px; display: block; }
		.tk-navlabel { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
		.tk-badge { margin-left: auto; flex: none; font-size: 10px; font-weight: 600; min-width: 17px; text-align: center;
		  padding: 1px 5px; border-radius: 999px; box-sizing: border-box; background: var(--tk-a-soft); color: var(--tk-a-text);
		  font-variant-numeric: tabular-nums; }
		.tk-badge-hot { background: var(--tk-grad); color: var(--tk-on-accent); }
		/* \u4E0A\u4E0B\u6587\u9884\u8B66\u89D2\u6807\uFF080.26 \u96C6\u6210\u63A5\u7EBF\uFF09\uFF1A\u8BED\u4E49\u8272\u5B9E\u5E95\uFF08DESIGN.md \xA72 \u4E09\u8272\u7EAA\u5F8B\u2014\u2014\u9EC4=\u9884\u8B66 \u7EA2=\u5371\u6025\uFF09 */
		.tk-badge-warn { background: var(--tk-warn); color: #1f1f1f; }
		.tk-badge-err { background: var(--tk-err); color: #fff; }
		.tk-rail-foot { margin-top: auto; display: flex; flex-direction: column; gap: 2px; }
		.tk-ver { margin: 8px 8px 0; font-size: 10px; color: var(--tk-dim); font-family: ui-monospace, monospace;
		  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
		/* \u4E3B\u533A\uFF1A\u89C6\u56FE\u5934\uFF0815px \u6807\u9898+\u4E00\u53E5\u526F\u6807+\u89C6\u56FE\u7EA7\u52A8\u4F5C\uFF0C\xA75\uFF09+ \u89C6\u56FE\u4F53\u5185\u6EDA\uFF0C\u5934\u90E8\u4E0E\u8F68\u5E38\u9A7B */
		.tk-main { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
		.tk-view { display: none; flex-direction: column; flex: 1 1 auto; min-height: 0; min-width: 0; }
		.tk-view-on { display: flex; }
		.tk-head { flex: none; display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
		  padding: 15px 20px 13px; border-bottom: 1px solid var(--tk-line); }
		.bt-bounded .tk-head { padding-right: 50px; }
		/* \u6307\u5357\u5C5E\u5C55\u5F00\u4F53\uFF08\xA76\uFF09\uFF1A\u865A\u7EBF\u9876\u8FB9\u5206\u9694\uFF0C\u4E0D\u5D4C\u5361\u7247\u5E95\u8272 */
		.tk-view-guide .tk-head { border-bottom-style: dashed; }
		.tk-view-guide .tk-scroll > .bt-card { background: transparent; border: 0; border-radius: 0; box-shadow: none; padding: 0; }
		.tk-head-text { min-width: 0; }
		.tk-h { margin: 0; font-size: 15px; font-weight: 600; letter-spacing: -.01em; line-height: 1.3; }
		.tk-p { margin: 2px 0 0; font-size: 11px; color: var(--tk-mut); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
		.tk-head-acts { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
		.tk-head .bt-filter { flex: 0 1 220px; min-width: 150px; height: 30px; }
		.tk-scroll { flex: 1 1 auto; min-height: 0; min-width: 0; display: flex; flex-direction: column; gap: 13px;
		  padding: 16px 20px 20px; }
		.bt-bounded .tk-scroll { overflow-y: auto; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.18) transparent; }
		.bt-bounded .tk-scroll::-webkit-scrollbar { width: 8px; }
		.bt-bounded .tk-scroll::-webkit-scrollbar-thumb { background: var(--tk-line-2); border-radius: 999px; }
		.bt-bounded .tk-scroll::-webkit-scrollbar-track { background: transparent; }
		.tk-strips { flex: none; display: flex; flex-direction: column; gap: 8px; padding: 10px 20px 0; }
		/* \u6536\u4EF6\u7BB1\u6982\u89C8\u74E6\u7247\uFF08\xA74\uFF09\uFF1A\u5927\u6570\u5B57 19px tabular + \u5C0F\u6807\u7B7E + \u5DE6\u7F18 3px \u8BED\u4E49\u8272\u6761\uFF1B\u7A84\u5BB9\u5668\u4E24\u884C\uFF08\xA78\uFF09\u3002
		   DOM \u987A\u5E8F=\u6807\u7B7E\u5728\u524D\u6570\u5B57\u5728\u540E\uFF08\u8BFB\u5C4F\u5FF5\u300C\u5F85\u53D6\u4EF6 3\u300D\u800C\u975E\u300C3 \u5F85\u53D6\u4EF6\u300D\uFF09\uFF0Ccolumn-reverse \u8D1F\u8D23\u89C6\u89C9\u4E0A\u6570\u5B57\u5728\u4E0A */
		.tk-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
		.tk-tile { background: var(--tk-surface); border: 1px solid var(--tk-line); border-radius: 12px;
		  padding: 11px 13px 10px; position: relative; overflow: hidden; box-sizing: border-box; min-width: 0;
		  display: flex; flex-direction: column-reverse; gap: 2px; }
		.tk-tile::after { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px;
		  background: var(--tk-tc, var(--tk-a)); opacity: .85; }
		.tk-tile-num { font-size: 19px; font-weight: 600; letter-spacing: -.02em; line-height: 1.15;
		  font-variant-numeric: tabular-nums; }
		.tk-tile-lab { font-size: 11px; color: var(--tk-mut); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
		.tk-tile-ok .tk-tile-num { color: var(--tk-ok); }
		.tk-tile-warn .tk-tile-num { color: var(--tk-warn); }
		.tk-tile-err .tk-tile-num { color: var(--tk-err); }
		@container (max-width: 975px) {
		  .tk-tiles { grid-template-columns: repeat(3, 1fr); }
		  .tk-head { padding: 13px 16px 11px; }
		  .tk-scroll { padding: 13px 16px 16px; }
		  .tk-strips { padding: 10px 16px 0; }
		}
		/* \u7B5B\u9009\u884C\uFF1A\u672A\u8BFB\u5F00\u5173\u5C45\u5DE6\u3001\u6765\u6E90 chips \u9760\u53F3\u968F\u6298\u884C */
		.bt-filterrow { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; justify-content: space-between; }
		.bt-filterrow .bt-chips { margin: 0; }
		/* \u53EA\u770B\u65B0\u5361\uFF1A\u72EC\u7ACB\u590D\u9009\u6846\u5F00\u5173\uFF08\u672A\u8BFB\u6570\u968F\u663E\uFF09 */
		.bt-newonly { display: inline-flex; align-items: center; gap: 6px; width: fit-content;
		  font-size: 12px; color: var(--bt-mut); cursor: pointer; user-select: none; margin: 0; }
		.bt-newonly:hover { color: var(--bt-a); }
		.bt-newonly input { appearance: none; width: 14px; height: 14px; border-radius: 4px;
		  border: 1px solid var(--bt-line); background: var(--bt-card); cursor: pointer; margin: 0;
		  display: grid; place-content: center; transition: border-color var(--bt-dur) var(--bt-ease); }
		.bt-newonly input::after { content: ''; width: 8px; height: 8px; transform: scale(0);
		  background: var(--bt-a); border-radius: 2px; transition: transform var(--bt-dur) var(--bt-ease); }
		.bt-newonly input:checked { border-color: var(--bt-a); }
		.bt-newonly input:checked::after { transform: scale(1); }
		/* \u5BFC\u51FA\u25BE\u83DC\u5355\uFF1A\u5DE5\u5177\u884C\u53F3\u4FA7\u951A\u5B9A\u7684\u5C0F\u6D6E\u5C42 */
		.bt-export-wrap { position: relative; display: inline-flex; }
		.bt-export-mask { position: fixed; inset: 0; z-index: 30; background: transparent; }
		.bt-export-menu { position: absolute; top: calc(100% + 4px); right: 0; z-index: 31;
		  display: flex; flex-direction: column; min-width: 168px; padding: 4px;
		  background: var(--dsw-specific-input-major, var(--bt-card, #171717));
		  border: 1px solid var(--bt-line); border-radius: 10px;
		  box-shadow: 0 8px 28px rgba(0,0,0,.4); }
		.bt-export-item { display: block; width: 100%; text-align: left; border: none; background: transparent;
		  color: inherit; font-size: 12px; font-family: inherit; padding: 7px 10px; border-radius: 7px;
		  cursor: pointer; white-space: nowrap; }
		.bt-export-item:hover { background: var(--bt-hover); }
		.bt-export-item:disabled { opacity: .45; cursor: default; }
		/* \u6D6E\u73B0\u5361\uFF08A \u6279\uFF09\uFF1Acanvas \u4E0A\u4E0D\u94FA\u5B9E\u8272\u5E95\u2014\u2014\u6781\u6DE1\u5E95 + 1px \u63CF\u8FB9 + \u9876\u90E8 1px \u5185\u53D1\u5149\uFF0C
		   \u5C42\u7EA7\u9760\u63CF\u8FB9\u4E0E\u5185\u6D6E\u73B0\u8868\u8FBE\uFF0C\u66FF\u6362\u7070\u5E95\u5757\u89C2\u611F */
		.bt-card { background: rgba(127,127,127,.03); border: 1px solid var(--bt-line); border-radius: 12px;
		  padding: 16px 18px; display: flex; flex-direction: column; gap: 12px;
		  box-shadow: var(--bt-inset), var(--bt-shadow); }
		.bt-head { display: flex; align-items: center; gap: 12px; }
		.bt-logo { width: 40px; height: 40px; border-radius: 11px; flex: none; overflow: hidden;
		  box-shadow: 0 2px 8px rgba(99,102,241,.35), inset 0 0 0 1px rgba(255,255,255,.18); }
		.bt-logo svg { display: block; }
		/* \u4E24\u7EA7\u6807\u9898\u9636\u68AF\uFF08\u5B57\u4F53\u7EAA\u5F8B\uFF09\uFF1A.bt-title 14px \u5361\u4E3B\u6807\u9898\uFF08\u6700\u9AD8\u4E00\u7EA7\uFF09\uFF0C.bt-title-sec
		   13px \u5361\u5185\u8282\u6807\u9898\u2014\u2014\u8282\u6807\u9898\u4E00\u5F8B\u8D70\u540E\u8005\uFF0C\u7981\u6B62\u884C\u5185 fontSize \u8986\u5199 */
		.bt-title { font-weight: 700; font-size: 14px; letter-spacing: -.01em; }
		.bt-title-sec { font-weight: 700; font-size: 13px; letter-spacing: -.01em; }
		.bt-sub { font-size: 12px; color: var(--bt-mut); line-height: 1.55; }
		.bt-spacer { flex: 1; }
		.bt-badge { font-size: 10px; font-weight: 600; padding: 3px 10px; border-radius: 999px;
		  color: var(--bt-mut); background: rgba(127,127,127,.1); border: 1px solid var(--bt-line);
		  font-variant-numeric: tabular-nums; }
		.bt-badge-hot { color: var(--bt-a); background: rgba(99,102,241,.1); border-color: rgba(99,102,241,.3); }
		/* bare \u6839\uFF08SendCard / ForeignBrowser / MemoryCard \u5D4C\u5165\u89C6\u56FE\u4F53\u65F6\u7684\u65E0\u58F3\u5BB9\u5668\uFF09 */
		.bt-bare { min-width: 0; }
		.bt-btn { cursor: pointer; border-radius: 10px; font-size: 12px; font-weight: 500; padding: 6px 16px;
		  border: 1px solid var(--bt-line); background: transparent; color: inherit; white-space: nowrap;
		  transition: border-color var(--bt-dur) var(--bt-ease), color var(--bt-dur) var(--bt-ease), background var(--bt-dur) var(--bt-ease), transform var(--bt-dur) var(--bt-ease); }
		.bt-btn:disabled { opacity: .5; cursor: default; }
		.bt-btn:not(:disabled):hover { border-color: var(--bt-a); color: var(--bt-a); transform: translateY(-1px); }
		.bt-btn:not(:disabled):active { transform: translateY(0); }
		.bt-btn-danger:not(:disabled):hover { border-color: var(--bt-err); color: var(--bt-err); }
		.bt-btn-confirm { background: var(--bt-err); border-color: transparent; color: #fff; }
		.bt-btn-confirm:not(:disabled):hover { color: #fff; transform: none; }
		.bt-banner { font-size: 12px; line-height: 1.6; border-radius: 10px; padding: 8px 12px; }
		/* \u56DE\u6267\u6A2A\u5E45\u4E09\u8272\u95ED\u96C6\uFF080.27 \u529F\u80FD13\uFF09\uFF1A\u6210\u529F\u7EFF / \u5F85\u786E\u8BA4\u9EC4 / \u5931\u8D25\u7EA2\u2014\u2014\u72B6\u6001\u4E09\u8272\u552F\u4E00\u6620\u5C04
		   \uFF08DESIGN \xA72\uFF09\uFF0C\u5E95\u7EB9\u4E0E\u63CF\u8FB9\u4E00\u5F8B --tk-* token\uFF0C\u7EC4\u4EF6\u96F6\u88F8\u8272\uFF1B\u5E26 1px \u540C\u8272\u63CF\u8FB9\u4E0E pill \u540C\u8BED\u6CD5\u3002
		   bt-banner-info \u4FDD\u7559\u7ED9\u975E\u56DE\u6267\u8BF4\u660E\u6761\uFF08\u7A7A\u6001 / \u68C0\u7D22\u5931\u8D25\u7B49\u4E2D\u6027\u6CE8\u8BB0\uFF09\uFF0C\u4E0D\u5360\u4E09\u8272\u95ED\u96C6\u8BED\u4E49 */
		.bt-banner-ok { color: var(--tk-ok); background: var(--tk-ok-soft); border: 1px solid var(--tk-ok-line); }
		.bt-banner-warn { color: var(--tk-warn); background: var(--tk-warn-soft); border: 1px solid var(--tk-warn-line); }
		.bt-banner-err { color: var(--tk-err); background: var(--tk-err-soft); border: 1px solid var(--tk-err-line); }
		.bt-banner-info { color: var(--bt-mut); background: rgba(127,127,127,.08); }
		/* \u5E26\u4F24\u63A5\u7BA1\u95E8\uFF080.3 \u6837\u5F0F\u4FEE\u6B63\uFF09\uFF1A\u4E2D\u6027 surface + \u5DE6\u4FA7\u9EC4\u8272\u5F3A\u8C03\u6761\u2014\u2014\u8B66\u793A\u8272\u53EA\u70B9\u6807\u9898\u4E0E\u4E25\u91CD\u5EA6\uFF0C
		   \u660E\u7EC6\u7528\u4E2D\u6027\u6587\u672C\u8272\uFF0C\u907F\u514D\u6574\u5757\u9EC4\u5E95\u9EC4\u5B57\u6DF9\u6CA1\u91CD\u70B9\uFF08\u622A\u56FE\u5BA1\u67E5\uFF1A\u6B64\u524D\u6574\u5757\u7425\u73C0\u8272\u53EF\u8BFB\u6027\u5DEE\uFF09 */
		.bt-preflight-gate { background: var(--tk-surface); color: var(--tk-text); border: 1px solid var(--tk-line-2);
		  border-left: 3px solid var(--tk-warn); border-radius: 10px; padding: 10px 12px; }
		.bt-preflight-title { color: var(--tk-warn); font-weight: 600; }
		.bt-preflight-basis { color: var(--tk-mut); }
		.bt-preflight-group { margin-top: 6px; }
		.bt-preflight-group-h { color: var(--tk-mut); font-size: 11px; text-transform: uppercase; letter-spacing: .04em;
		  border-bottom: 1px solid var(--tk-line-2); padding-bottom: 3px; margin-bottom: 3px; }
		.bt-preflight-line { display: flex; gap: 6px; min-width: 0; color: var(--tk-text); line-height: 1.5; }
		.bt-preflight-dot { flex: 0 0 auto; width: 6px; height: 6px; border-radius: 50%; margin-top: 5px; background: var(--tk-warn); }
		.bt-preflight-dot-sev { background: var(--tk-err); }
		/* \u547D\u4EE4\u9762\u677F\uFF080.27 \u529F\u80FD9\uFF09\uFF1ACtrl/\u2318+K \u524D\u95E8\u2014\u2014fixed \u5C45\u4E2D\u6D6E\u5728\u5F53\u524D\u89C6\u56FE\u4E0A\uFF08\u6D6E\u5C42\u6001 z \u9AD8\u4E8E\u58F3\u5185\u5BB9\uFF0C
		   \u4F4E\u4E8E chip \u5524\u51FA\u5C42\uFF09\uFF0C\u5E95\u7EB9\u63CF\u8FB9\u6587\u5B57\u4E00\u5F8B --tk-* token\uFF0C\u9009\u4E2D\u6001\u540C\u5BFC\u822A\u8F68 a-soft \u8BED\u6CD5 */
		.tk-palette-mask { position: fixed; inset: 0; z-index: 9999; background: var(--tk-mask, rgba(0,0,0,.32)); }
		.tk-palette { position: fixed; top: 14%; left: 50%; transform: translateX(-50%); width: min(520px, 92vw);
		  z-index: 10000; background: var(--tk-canvas-bg); color: var(--tk-text); border: 1px solid var(--tk-line-2);
		  border-radius: 14px; box-shadow: var(--tk-shadow); overflow: hidden; }
		.tk-palette-input { width: 100%; box-sizing: border-box; border: 0; outline: none; background: transparent;
		  color: var(--tk-text); font-size: 13px; font-family: inherit; padding: 12px 14px; border-bottom: 1px solid var(--tk-line); }
		.tk-palette-input::placeholder { color: var(--tk-dim); }
		.tk-palette-list { max-height: 320px; overflow: auto; padding: 6px; display: grid; gap: 2px; }
		.tk-palette-item { display: flex; align-items: center; gap: 8px; width: 100%; text-align: left; border: 0;
		  background: transparent; color: var(--tk-text); font-size: 12.5px; font-family: inherit; padding: 8px 10px;
		  border-radius: 8px; cursor: pointer; }
		.tk-palette-item:hover { background: var(--tk-surface); }
		.tk-palette-item[aria-selected="true"] { background: var(--tk-a-soft); color: var(--tk-a-text); font-weight: 600; }
		.tk-palette-key { margin-left: auto; flex: none; font-size: 10px; font-family: ui-monospace, monospace;
		  color: var(--tk-dim); border: 1px solid var(--tk-line); border-radius: 5px; padding: 1px 5px; }
		.tk-palette-item[aria-selected="true"] .tk-palette-key { color: var(--tk-a-text); border-color: var(--tk-a-line); }
		.tk-palette-empty { font-size: 12px; color: var(--tk-mut); padding: 14px; text-align: center; }
		/* \u5361\u884C\uFF1A\u63CF\u8FB9\u6D6E\u73B0\u884C\u2014\u2014\u884C\u5C42\u63CF\u8FB9\u9ED8\u8BA4\u900F\u660E\uFF08\u5360\u4F4D\u4E0D\u753B\u6846\uFF09\uFF0Chover \u624D\u6D6E\u73B0 1px \u63CF\u8FB9\uFF1B
		   \u672A\u8BFB\u884C\u5E38\u9A7B\u54C1\u724C\u63CF\u8FB9\uFF0C\u957F\u5217\u8868\u91CC\u4E0D hover \u4E5F\u80FD\u4E00\u773C\u5206\u8FA8\u3002\u5E38\u9A7B\u63CF\u8FB9\u53EA\u7559\u7ED9\u5361\u4E0E\u5D4C\u5957
		   \u9884\u89C8\u4E24\u7EA7\uFF0C\u884C\u5C42\u4E0D\u53C2\u4E0E\u2014\u201430s \u8F6E\u8BE2\u6574\u8868\u5237\u65B0\u7684\u957F\u5217\u8868\u4E0D\u6210\u5361\u6D77\u3002\u884C\u5165\u573A\u65E0\u52A8\u753B
		   \uFF08\u5237\u65B0\u4E0D\u95EA\uFF09\uFF0C\u52A8\u6548\u53EA\u6302\u5728 hover/\u72B6\u6001\u53D8\u5316\u4E0A\uFF08token\uFF1A--bt-ease/--bt-dur\uFF09 */
		.bt-rows { display: flex; flex-direction: column; gap: 4px; }
		.bt-pending { line-height: 1.45; display: flex; flex-wrap: wrap; gap: 2px 10px; align-items: flex-start;
		  border-radius: 12px; padding: 10px 12px; font-size: 12px;
		  border: 1px solid transparent; position: relative; box-shadow: var(--bt-inset);
		  cursor: pointer; transition: background var(--bt-dur) var(--bt-ease), border-color var(--bt-dur) var(--bt-ease); }
		.bt-pending:hover { background: var(--bt-hover); border-color: var(--bt-line); }
		.bt-pending:focus-visible { outline: 2px solid var(--bt-a); outline-offset: -2px; }
		.bt-pending-open { background: var(--bt-hover); }
		.bt-pending-unread { background: rgba(99,102,241,.07); border-color: rgba(99,102,241,.3); }
		.bt-pending-unread:hover { background: rgba(99,102,241,.11); border-color: rgba(99,102,241,.45); }
		.bt-pending-unread::before { content: ''; position: absolute; left: 0; top: 10px; bottom: 10px;
		  width: 3px; border-radius: 999px; background: linear-gradient(180deg, #6366F1, #8B5CF6);
		  transform-origin: top; animation: bt-bar-in var(--bt-dur) var(--bt-ease); }
		@keyframes bt-bar-in { from { transform: scaleY(0); } to { transform: scaleY(1); } }
		.bt-pending-unread.bt-pending-open::before { top: 10px; }
		.bt-pend-icon { flex: none; margin-top: 1px; }
		.bt-pend-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
		.bt-pend-line1 { display: flex; align-items: baseline; gap: 8px; }
		.bt-pending-title { flex: 1; min-width: 0; font-weight: 600; font-size: 13px; line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
		.bt-pend-time { flex: none; font-size: 11px; color: var(--bt-mut); font-variant-numeric: tabular-nums; }
		.bt-pending-chev { flex: none; font-size: 10px; color: var(--bt-mut); align-self: flex-start; margin-top: 3px; transition: transform var(--bt-dur) var(--bt-ease); }
		.bt-pending-open .bt-pending-chev { transform: rotate(90deg); }
		.bt-pend-meta { display: flex; gap: 6px; align-items: baseline; font-size: 11px; color: var(--bt-mut);
		  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }
		.bt-pend-src { font-weight: 500; }
		.bt-pend-dot { opacity: .45; }
		.bt-pend-id { font-family: ui-monospace, monospace; font-size: 11px; color: var(--bt-id); }
		/* \u5C55\u5F00\u9884\u89C8\uFF1A\u5185\u5D4C\u8F6F\u9762\u677F\uFF08\u5706\u89D2 + \u63CF\u8FB9 + \u54C1\u724C\u5DE6\u7F18\uFF09\uFF0C\u4E0E\u884C\u4F53\u6709\u660E\u786E\u4ECE\u5C5E\u5173\u7CFB */
		.bt-preview { flex-basis: 100%; font-size: 12px; line-height: 1.65; color: inherit;
		  background: var(--bt-card); border: 1px solid var(--bt-line); border-left: 2px solid var(--bt-a);
		  border-radius: 10px;
		  padding: 9px 12px; margin: 6px 0 2px 2px; white-space: pre-wrap;
		  word-break: break-word; display: flex; flex-direction: column; gap: 4px; }
		.bt-preview-hint { font-size: 11px; color: var(--bt-mut); }
		/* \u5C55\u5F00\u6001\u52A8\u4F5C\u884C\uFF1A\u9884\u89C8\u63D0\u793A + \u5355\u5361\u5BFC\u51FA\u6309\u94AE */
		.bt-preview-actions { display: flex; align-items: center; gap: 8px; justify-content: space-between;
		  white-space: normal; }
		/* 0.27 \u673A\u5668\u951A\u70B9\uFF08\u53D6\u4EF6\u9996\u5C4F\uFF09\uFF1AHEAD/\u5206\u652F/dirty/\u672B\u547D\u4EE4+\u8F93\u51FA\uFF0C\u503C\u7EA7\u4FDD\u771F */
		.bt-anchor { font-size: 12px; line-height: 1.6; color: var(--bt-mut); white-space: pre-wrap;
		  word-break: break-word; border-left: 2px solid var(--bt-a); padding: 4px 8px; }
		.bt-anchor b { color: var(--bt-text, inherit); font-weight: 600; }
		/* 0.27 \u63A5\u529B\u8DF3\u8F6C\u6761\uFF08\u7236\u5B50\u4E92\u8DF3\uFF09\uFF1A\u6309\u94AE\u8D70\u65E2\u6709 token\uFF0C\u574F\u94FE\u7528 disabled + title \u7ED9\u7406\u7531 */
		.bt-relay-jump { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 12px;
		  color: var(--bt-mut); padding: 6px 0; }
		.bt-relay-jump button { font-size: 12px; min-height: 26px; }
		/* 0.27 \u4EA4\u63A5\u9884\u89C8-\u786E\u8BA4\uFF1A\u516D\u6BB5\u53EF\u7F16\u8F91 + \u951A\u70B9 + \u53D6\u6D88/\u786E\u8BA4 */
		.bt-hp-mask { position: fixed; inset: 0; z-index: 9998; background: var(--tk-mask, rgba(0,0,0,.32)); }
		.bt-hp { position: fixed; z-index: 9999; inset: 0; margin: auto; width: min(720px, calc(100vw - 24px)); }
		.bt-hp-grid { display: grid; gap: 10px; }
		.bt-hp-field { display: flex; flex-direction: column; gap: 4px; }
		.bt-hp-field label { font-size: 12px; color: var(--bt-mut); font-weight: 600; }
		.bt-hp-field textarea { width: 100%; box-sizing: border-box; min-height: 76px; resize: vertical;
		  font: inherit; font-size: 13px; line-height: 1.6; color: var(--bt-text, inherit);
		  background: var(--bt-card); border: 1px solid var(--bt-line); border-radius: 8px; padding: 8px 10px; }
		.bt-hp-actions { display: flex; gap: 8px; justify-content: flex-end; align-items: center; margin-top: 10px; }
		/* \u6536\u4EF6\u7BB1\u5DE5\u5177\u884C\uFF1A\u5373\u65F6\u8FC7\u6EE4\u8F93\u5165 + \u5BFC\u51FA\u5168\u90E8\uFF08\u8FC7\u6EE4\u8BCD\u7A7A = \u5168\u91CF\uFF09 */
		.bt-inbox-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: -2px; }
		.bt-inbox-toolbar .bt-filter { flex: 1 1 180px; }
		/* \u5361\u94FE\u5386\u53F2\uFF08\u6536\u4EF6\u7BB1\u89C6\u56FE\u300C\u5386\u53F2\u300D\u5757\uFF09\uFF1A\u5757\u5934\u590D\u7528 .bt-pending \u884C\u7EAA\u5F8B\uFF1B\u884C\u4E0E\u5C55\u5F00\u4F53\u540C\u6B3E */
		.bt-history { margin-top: 14px; border-top: 1px dashed var(--bt-line); padding-top: 10px; }
		.bt-history-body { display: grid; gap: 6px; padding: 8px 0 2px; }
		.bt-history-state { font-size: 12px; color: var(--bt-mut); padding: 2px 4px; }
		.bt-history-err { color: var(--bt-err, #e5484d); }
		.bt-history-row-wrap { display: grid; }
		.bt-history-row { border: 0; }
		.bt-history-stop { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
		.bt-filter { flex: 1; min-width: 0; height: 32px; box-sizing: border-box;
		  border: 1px solid var(--bt-line); border-radius: 10px; background: var(--bt-card);
		  color: inherit; font-size: 12px; padding: 0 10px; outline: none;
		  transition: border-color var(--bt-dur) var(--bt-ease), box-shadow var(--bt-dur) var(--bt-ease); }
		.bt-filter:focus { border-color: var(--bt-a); box-shadow: 0 0 0 3px rgba(99,102,241,.15); }
		.bt-filter::placeholder { color: var(--bt-mut); opacity: .75; }
		/* \u884C\u5185\u5C0F\u5FBD\u6807\uFF1A\u300C\u65B0\u300D\uFF08\u672A\u5C55\u5F00\u8FC7\u7684\u5361\uFF09\u4E0E\u5206\u7EC4\u8BA1\u6570\uFF0C\u540C\u4E00\u57FA\u5EA7\u3002
		   C \u6279\u964D\u9971\u548C\uFF1A\u4F4E\u9971\u548C\u5E95 + 1px \u540C\u8272\u63CF\u8FB9\uFF0C\u89C6\u89C9\u6743\u91CD\u964D\u4E00\u6863\uFF1B\u5B57\u53F7 11px\u2014\u2014\u6587\u6848\u662F\u4E2D\u6587\uFF08\xA73 \u4E0B\u9650\uFF0C\u4E0E .tk-pill \u540C\u88C1\u51B3\uFF09 */
		.bt-tag { font-size: 11px; font-weight: 600; line-height: 1.5; padding: 1px 8px;
		  border-radius: 999px; flex: none; white-space: nowrap; box-sizing: border-box; letter-spacing: .01em; }
		.bt-tag-new { color: var(--bt-warn); background: rgba(251,191,36,.08); border: 1px solid rgba(251,191,36,.32); }
		.bt-tag-lowinfo { color: var(--bt-mut); background: rgba(127,127,127,.06); border: 1px solid var(--bt-line); }
		.bt-tag-group { color: var(--bt-a); background: rgba(99,102,241,.08); border: 1px solid rgba(99,102,241,.3); }
		/* \u7EC4\u5185\u6210\u5458\u884C\uFF1A\u6574\u4F53\u53F3\u7F29\u8FDB\uFF0C\u89C6\u89C9\u4E0A\u6302\u5728\u7EC4\u5934\u4E0B */
		.bt-pending-member { margin-left: 20px; }
		/* \u884C\u5916\u58F3\uFF08\u4E2D\u6027\u5BB9\u5668\uFF0C\u5185\u542B role=button \u884C + \u5144\u5F1F\u9884\u89C8\u5757\uFF09\uFF1A\u5EF6\u7EED\u539F\u5148\u884C\u5185 flex-wrap \u5E03\u5C40 */
		.bt-pending-wrap { display: flex; flex-wrap: wrap; }
		/* ===== \u8BBE\u7F6E\u5361\uFF08DESIGN.md \xA74 \u8BBE\u7F6E\u5361\u9875\u7B7E / \u539F\u578B\u7A97\u53E3 2\uFF09=====
		   \u81EA\u94FA canvas \u7684\u6DF1\u8272\u6307\u6325\u53F0\u5757\uFF08--bt-* \u884C\u5185\u6052\u8D70\u6697\u8F74\uFF0C\u6D45\u8272\u5BBF\u4E3B\u9875\u91CC\u4E0D\u7FFB\u767D\uFF0C\u540C\u5DE5\u4F5C\u53F0\u5185\u5D4C\u5904\u7406\uFF09\uFF1A
		   \u5934\u884C\uFF08logo+\u6807\u9898+\u5206\u6BB5\u5668+\u52A8\u4F5C\uFF09+ \u4E09\u6BB5\u9875\u7B7E\u9762\u677F\uFF08\u547D\u4EE4\u901F\u89C8 / \u652F\u6301\u77E9\u9635 / \u5F00\u5173\u8BED\u4E49\uFF09\uFF0C\u7981\u6B62\u957F\u6EDA\u52A8\u4E00\u5C4F\u5230\u5E95 */
		.tk-set { position: relative; overflow: hidden; box-sizing: border-box; min-width: 0;
		  background: var(--tk-canvas-bg); color: var(--tk-text); border: 1px solid var(--tk-line); border-radius: 16px;
		  padding: 16px 20px 20px; display: flex; flex-direction: column; gap: 13px;
		  box-shadow: inset 0 1px 0 rgba(255,255,255,.05); }
		/* \u9876\u8FB9 3px \u54C1\u724C\u6E10\u53D8\u6761\uFF08\xA72\uFF1Aaccent \u6E10\u53D8\u7528\u4E8E win \u9876\u6761\uFF09 */
		.tk-set::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
		  background: var(--tk-edge-grad); opacity: .9; }
		.tk-set-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; min-width: 0; }
		.tk-set-logo { width: 26px; height: 26px; flex: none; display: block; overflow: hidden; border-radius: 8px;
		  filter: drop-shadow(var(--tk-glow)); }
		.tk-set-logo svg { display: block; }
		.tk-set-text { min-width: 0; flex: 0 1 auto; }
		.tk-set-title { font-size: 13px; font-weight: 600; letter-spacing: -.01em; line-height: 1.3; color: var(--tk-text); }
		.tk-set-sub { font-size: 11px; color: var(--tk-dim); margin-top: 1px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
		.tk-set-acts { display: flex; align-items: center; gap: 8px; flex: none; }
		/* \u5206\u6BB5\u5668\uFF1A3px \u5185\u8DDD\u5BB9\u5668 + 7px \u5706\u89D2\u9875\u7B7E\uFF0C\u9009\u4E2D\u9875\u7B7E\u54C1\u724C\u6E10\u53D8\uFF08\xA74\uFF09\uFF1Bbutton+aria-selected \u8BED\u4E49 */
		.tk-tabs { display: flex; gap: 3px; padding: 3px; width: fit-content; max-width: 100%; box-sizing: border-box;
		  background: var(--tk-surface); border: 1px solid var(--tk-line); border-radius: 9px; margin-left: auto; }
		.tk-tab { border: 0; background: transparent; color: var(--tk-mut); font-family: inherit; font-size: 12px; font-weight: 500;
		  line-height: 1.3; padding: 6px 15px; border-radius: 7px; cursor: pointer; white-space: nowrap;
		  transition: background var(--bt-dur) var(--bt-ease), color var(--bt-dur) var(--bt-ease); }
		.tk-tab:hover { color: var(--tk-text); background: var(--tk-surface-2); }
		.tk-tab:focus-visible { outline: 2px solid var(--tk-a); outline-offset: 2px; }
		.tk-tab[aria-selected="true"] { background: var(--tk-grad); color: var(--tk-on-accent); font-weight: 600;
		  box-shadow: var(--tk-glow-ctl); }
		/* \u9762\u677F\uFF1A\u4E09\u5757\u5E38\u9A7B\u6302\u8F7D\uFF0Chidden \u5207\u6362\uFF08\u4E0E\u5DE5\u4F5C\u53F0\u89C6\u56FE\u540C\u4E00\u624B\u6CD5\uFF1Adisplay \u7531\u7C7B\u63A7\u5236\uFF0Chidden \u5C5E\u6027\u7ED9\u8BED\u4E49\uFF09 */
		.tk-pane { display: none; flex-direction: column; gap: 10px; min-width: 0; }
		.tk-pane-on { display: flex; }
		.tk-pane[hidden] { display: none; }
		.tk-pane-lead { font-size: 11px; color: var(--tk-dim); }
		/* \u547D\u4EE4\u901F\u89C8\u7F51\u683C\uFF1Amono \u952E + \u8BF4\u660E\u6587\u6848\uFF08\xA73 \u4EE3\u7801 ui-monospace\uFF09\uFF1B\u6570\u636E\u6E90\u4E0D\u53D8\uFF08/handoff \xB7 /inbox \xB7 /resume-*\uFF09 */
		.tk-cmds { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 8px; }
		.tk-cmd { display: flex; align-items: center; gap: 9px; min-width: 0; box-sizing: border-box;
		  border: 1px solid var(--tk-line); border-radius: 9px; padding: 9px 12px; background: var(--tk-surface);
		  transition: border-color var(--bt-dur) var(--bt-ease), opacity var(--bt-dur) var(--bt-ease); }
		.tk-cmd:hover { border-color: var(--tk-a-line); }
		.tk-cmd .bt-icon { width: 16px; height: 16px; flex: none; border-radius: 5px; }
		.tk-cmd-key { font-family: ui-monospace, monospace; font-size: 11px; font-weight: 600; color: var(--tk-text); flex: none; }
		.tk-cmd-key-primary { color: var(--tk-a-text); }
		.tk-cmd-desc { font-size: 11px; color: var(--tk-mut); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
		.tk-cmd-off { opacity: .42; }
		.bt-icon { display: inline-flex; align-items: center; justify-content: center; border-radius: 6px;
		  flex: none; overflow: hidden; box-shadow: inset 0 0 0 1px rgba(255,255,255,.14), 0 1px 2px rgba(0,0,0,.16); }
		.bt-icon svg { display: block; }
		.bt-icon-full { border-radius: 50%; }
		.bt-icon-full svg { width: 100%; height: 100%; }
		.bt-icon-letter { color: #fff; font-weight: 700; font-size: 11px; line-height: 1; letter-spacing: -.02em; user-select: none; }
		/* \u652F\u6301\u77E9\u9635\uFF08\u4E8C\u5341\u4E09\u5BB6\uFF09\uFF1A\u540D\u79F0\u5217\uFF08\u54C1\u724C\u56FE\u6807+\u89C4\u8303\u540D+mono id+\u54E8\u5175\u63D0\u793A\uFF09/ \u4F1A\u8BDD\u6570 / \u72B6\u6001 pill / \u5F00\u5173 */
		.tk-mx { display: flex; flex-direction: column; }
		.tk-mxr { display: grid; grid-template-columns: minmax(170px, auto) 1fr auto auto; gap: 11px; align-items: center;
		  padding: 8px 4px; border-bottom: 1px solid var(--tk-line); border-radius: 8px;
		  transition: opacity var(--bt-dur) var(--bt-ease), background var(--bt-dur) var(--bt-ease); }
		.tk-mxr:hover { background: var(--tk-surface); }
		.tk-mxr:last-child { border-bottom: 0; }
		/* \u7070\u884C = \u672C\u673A\u672A\u88C5\u6216\u6682\u65E0\u4F1A\u8BDD\uFF08note \u4E3A\u7A7A\uFF09\uFF1B\u5F85\u786E\u8BA4\u884C\u4FDD\u6301\u5168\u4EAE\uFF0C\u9EC4 pill \u7B2C\u4E00\u773C\u53EF\u8FA8 */
		.tk-mxr-idle { opacity: .5; }
		.tk-mxr-idle:hover { opacity: .85; }
		.tk-mname-col { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
		.tk-mname-wrap { display: flex; align-items: center; gap: 8px; min-width: 0; }
		.tk-mname { font-size: 13px; font-weight: 600; letter-spacing: -.01em; color: var(--tk-text); white-space: nowrap; }
		.tk-mid { font-family: ui-monospace, monospace; font-size: 11px; color: var(--tk-dim); }
		/* \u5047 0 \u54E8\u5175\u6D6E\u51FA\uFF1Asupported \u4E14 note \u975E\u7A7A\u65F6\u884C\u5185\u9EC4\u8272\u5C0F\u5B57\uFF08\u4E0D\u53EA\u653E title\uFF09\uFF0C\u4E0E pill \u540C\u8F74 */
		.tk-mnote { font-size: 11px; line-height: 1.5; color: var(--tk-warn); max-width: 360px; overflow-wrap: anywhere; }
		.tk-mstat { font-size: 11px; color: var(--tk-mut); text-align: right; overflow: hidden; text-overflow: ellipsis;
		  white-space: nowrap; font-variant-numeric: tabular-nums; }
		/* \u4E91\u7AEF\u5BFC\u51FA\u843D\u76D8\u6807\uFF08\u77E9\u9635 stat \u5217\u5185\u8054\uFF09\uFF1A\u6709\u5BFC\u51FA\u6587\u4EF6\u624D\u51FA\uFF0C\u9752\u8272\u5C0F\u80F6\u56CA\u4E0E pill \u540C\u5B57\u53F7 */
		.tk-mexp { font-size: 11px; font-weight: 600; padding: 2px 9px; border-radius: 999px; flex: none;
		  color: var(--tk-a2); background: color-mix(in srgb, var(--tk-a2) 12%, transparent);
		  border: 1px solid color-mix(in srgb, var(--tk-a2) 38%, transparent); margin-left: 8px; }
		/* \u72B6\u6001 pill\uFF08\xA74\uFF09\uFF1A11px/600 \u80F6\u56CA\uFF08\xA73 \u4E2D\u6587\u4E0B\u9650 11px \u4F18\u5148\u4E8E\u539F\u578B\u7684 10px\u2014\u2014\u6587\u6848\u662F\u4E2D\u6587\uFF09\uFF0C
		   ok/warn \u4E24\u8272\u5E95\u7EB9+\u63CF\u8FB9\uFF0C\u6587\u6848\u95ED\u96C6\uFF08\u652F\u6301 / \u5F85\u786E\u8BA4 / \u4E0D\u53EF\u7528\uFF09 */
		.tk-pill { font-size: 11px; font-weight: 600; padding: 2px 9px; border-radius: 999px; flex: none;
		  min-width: 34px; text-align: center; box-sizing: border-box; letter-spacing: .01em; white-space: nowrap; }
		.tk-pill-ok { color: var(--tk-ok); background: var(--tk-ok-soft); border: 1px solid var(--tk-ok-line); }
		.tk-pill-warn { color: var(--tk-warn); background: var(--tk-warn-soft); border: 1px solid var(--tk-warn-line); }
		/* \u5F00\u5173\uFF08\xA74\uFF09\uFF1A34\xD719 \u5706\u89D2\u8F68\uFF08\u89C6\u89C9\uFF09\uFF0C\u9009\u4E2D\u54C1\u724C\u6E10\u53D8\uFF0C\u767D\u8272\u6ED1\u5757\u5E26\u6295\u5F71\uFF1B\u6ED1\u5757\u53EA\u52A8 transform\uFF08\xA77\uFF09\u3002
		   \u547D\u4E2D\u533A\uFF1A\u900F\u660E ::before \u4E0A\u4E0B\u5404\u6269 3px \u2192 25px \u9AD8\uFF0C\u6EE1\u8DB3 \xA78 \u53EF\u70B9\u76EE\u6807 \u226524px\uFF0C\u8F68\u5C3A\u5BF8\u4E0D\u53D8 */
		.tk-switch { cursor: pointer; width: 34px; height: 19px; border-radius: 999px; border: 0; padding: 0;
		  background: var(--tk-line-2); position: relative; justify-self: end; flex: none;
		  transition: background var(--bt-dur) var(--bt-ease); }
		.tk-switch::before { content: ''; position: absolute; left: 0; right: 0; top: -3px; bottom: -3px; }
		.tk-switch:disabled { opacity: .45; cursor: default; }
		.tk-switch:focus-visible { outline: 2px solid var(--tk-a); outline-offset: 2px; }
		.tk-switch::after { content: ''; position: absolute; top: 2.5px; left: 2.5px; width: 14px; height: 14px; border-radius: 50%;
		  background: var(--tk-on-accent); box-shadow: 0 1px 3px rgba(0,0,0,.35); transition: transform var(--bt-dur) var(--bt-ease); }
		.tk-switch-on { background: var(--tk-grad); }
		.tk-switch-on::after { transform: translateX(15px); }
		/* \u5F00\u5173\u8BED\u4E49\uFF1A\u865A\u7EBF\u63CF\u8FB9\u900F\u660E\u9762\uFF08\xA76 \u4E0D\u5D4C\u5957\u5361\u7247\u5E95\u8272\uFF09\uFF0C\u4E24\u6BB5\u8BF4\u660E */
		.tk-sem { border: 1px dashed var(--tk-line); border-radius: 12px; padding: 13px 16px;
		  font-size: 12px; color: var(--tk-mut); line-height: 1.7; display: flex; flex-direction: column; gap: 8px; }
		.tk-sem p { margin: 0; }
		.bt-note { font-size: 12px; color: var(--bt-mut); line-height: 1.6; border-left: 2px solid var(--bt-line);
		  padding-left: 10px; }
		.bt-note summary { cursor: pointer; user-select: none; list-style: none; display: flex; align-items: center; gap: 6px; }
		.bt-note summary::-webkit-details-marker { display: none; }
		.bt-note summary::before { content: '\u25B8'; font-size: 10px; transition: transform var(--bt-dur) var(--bt-ease); }
		.bt-note[open] summary::before { transform: rotate(90deg); }
		.bt-note-body { margin-top: 6px; }
		/* \u7A84\u5BB9\u5668\uFF08\u4FA7\u680F\u6536\u7A84\uFF09\uFF1A\u77E9\u9635\u884C\u6536\u6389\u4F1A\u8BDD\u6570\u5217\uFF0C\u907F\u514D\u6324\u538B\u6362\u884C\uFF08\u547D\u4EE4\u7F51\u683C\u8D70 auto-fill \u81EA\u7136\u5355\u5217\uFF09\uFF1B\u89C4\u5219\u89C1\u6587\u672B @container */
		/* \u6765\u6E90\u7B5B\u9009 chips\uFF1A\u5168\u90E8/\u5404\u5BB6/\u53EA\u770B\u65B0\u5361\uFF0Cpill \u57FA\u5EA7 + \u9009\u4E2D\u6001\u54C1\u724C\u63CF\u8FB9 */
		.bt-chips { display: flex; flex-wrap: wrap; gap: 6px 8px; margin: 2px 0 8px; }
		.bt-chip { display: inline-flex; align-items: center; gap: 6px; cursor: pointer;  border: 1px solid var(--bt-line); border-radius: 999px; padding: 3px 12px;
		  background: transparent; color: var(--bt-mut); font-size: 11px; font-weight: 500;
		  font-variant-numeric: tabular-nums;
		  transition: border-color var(--bt-dur) var(--bt-ease), color var(--bt-dur) var(--bt-ease), background var(--bt-dur) var(--bt-ease); }
		.bt-chip:hover { border-color: var(--bt-a); color: var(--bt-a); }
		.bt-chip-on { color: var(--bt-a-text); background: rgba(99,102,241,.12);
		  border-color: rgba(99,102,241,.45); font-weight: 600; }
		.bt-chip-count { font-size: 10px; opacity: .75; }
		/* chips \u5185\u54C1\u724C\u56FE\u6807\uFF08\u6765\u6E90\u7B5B\u9009 / \u63A5\u6536\u65B9\u9009\u62E9 / \u5916\u90E8\u4F1A\u8BDD\u6D4F\u89C8\u5668 pills \u540C\u6B3E\uFF09 */
		.bt-chip svg { width: 13px; height: 13px; display: block; }
		/* \u5916\u90E8\u4F1A\u8BDD\u6D4F\u89C8\u5668\uFF1A\u884C + \u9884\u89C8\u5C55\u5F00\u4F53\u3002\u63A5\u7BA1/\u5BC4\u5B58\u4E00\u952E\u6295\u9012\u2014\u2014\u9762\u677F\u4E0D\u4EA7\u5361\uFF0C
		 * \u84B8\u998F\u90FD\u5728\u4F1A\u8BDD\u91CC\u7531\u6A21\u578B\u5B8C\u6210\uFF08\u5361\u7247\u8D28\u91CF\u8DDF\u6A21\u578B\u80FD\u529B\u8D70\uFF09\u3002
		 * \u6837\u5F0F\uFF1A\u4E3B\u64CD\u4F5C\u300C\u63A5\u7BA1\u300D\u6709\u4E3B\u6309\u94AE\u6743\u91CD\uFF1B\u52A8\u4F5C\u6309\u94AE\u5B9A\u5BBD\u9632\u72B6\u6001\u6587\u6848\u5207\u6362\u8DF3\u52A8\uFF1B
		 * chips \u4E0E\u6309\u94AE\u8865\u952E\u76D8\u7126\u70B9\u73AF\u3002 */
		/* primary \u6309\u94AE\uFF08\xA74/\xA76\uFF09\uFF1A\u54C1\u724C\u6E10\u53D8\u5E95 + on-accent \u6587\u5B57 + \u54C1\u724C\u6295\u5F71 --tk-glow\uFF08\u539F\u578B tk-btn.primary \u540C\u6CD5\uFF09\uFF1B
		   \u60AC\u6D6E\u53EA\u63D0\u4EAE\uFF08brightness\uFF09\u4E0D\u6362\u8272\uFF0C\u57FA\u7C7B hover \u7684\u63CF\u8FB9/\u6587\u5B57\u6362\u8272\u5728\u6B64\u8986\u76D6\uFF1B\u5168\u90E8\u8D70 --tk-* token */
		.bt-btn-primary { color: var(--tk-on-accent); border-color: transparent; background: var(--tk-grad); font-weight: 600;
		  box-shadow: var(--tk-glow); transition: filter var(--bt-dur) var(--bt-ease), transform var(--bt-dur) var(--bt-ease); }
		.bt-btn-primary:not(:disabled):hover { background: var(--tk-grad); border-color: transparent; color: var(--tk-on-accent);
		  filter: brightness(1.12); transform: translateY(-1px); }
		.bt-fsess-act .bt-btn-xs { min-width: 4.5em; }
		.bt-chip:focus-visible, .bt-btn:focus-visible { outline: 2px solid var(--bt-a); outline-offset: 2px; }
		.bt-chip-off { opacity: .4; }
		.bt-chip-off:hover { border-color: var(--bt-line); color: var(--bt-mut); }
		.bt-btn-xs { font-size: 11px; padding: 2px 8px; border-radius: 8px; }
		.bt-fsess { min-width: 0; border: 1px solid var(--bt-line); border-radius: 10px; padding: 7px 10px; margin-bottom: 6px; background: var(--bt-card); }
		.bt-fsess-line1 { display: flex; gap: 8px; align-items: baseline; }
		.bt-fsess-title { flex: 1; min-width: 0; font-size: 13px; font-weight: 600; overflow: hidden;
		  text-overflow: ellipsis; white-space: nowrap; cursor: pointer; border-radius: 4px; }
		.bt-fsess-title:hover { color: var(--bt-a); }
		.bt-fsess-title:focus-visible { outline: 2px solid var(--bt-a); outline-offset: 2px; }
		.bt-fsess-time { flex: none; font-size: 11px; color: var(--bt-mut); font-variant-numeric: tabular-nums; }
		.bt-fsess-line2 { display: flex; gap: 8px; align-items: center; margin-top: 4px; }
		.bt-fsess-src { display: inline-flex; align-items: center; gap: 5px; flex: none; max-width: 32%;
		  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; font-weight: 600; }
		.bt-fsess-src svg { flex: none; }
		.bt-fsess-id { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
		  font-size: 11px; color: var(--bt-mut); cursor: pointer; font-variant-numeric: tabular-nums; }
		.bt-fsess-id:hover { color: var(--bt-a); }
		.bt-fsess-id:focus-visible { outline: 2px solid var(--bt-a); outline-offset: 2px; }
		.bt-fsess-act { flex: none; display: flex; gap: 4px; }
		.bt-fsprev { margin-top: 7px; padding-top: 7px; border-top: 1px dashed var(--bt-line); display: grid;
		  gap: 3px; font-size: 11px; }
		.bt-fsprev-line { display: flex; gap: 6px; min-width: 0; }
		.bt-fsprev-label { flex: none; color: var(--bt-mut); }
		.bt-fsprev-text { min-width: 0; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3;
		  -webkit-box-orient: vertical; word-break: break-word; }
		.bt-fsprev-warn { color: var(--bt-warn); }
		.bt-fs-empty { padding: 8px 2px; }
		.bt-fs-count { margin: 8px 0 6px; }
		/* \u9AA8\u67B6\u5C4F\uFF08E \u6279\uFF09\uFF1Astate \u672A\u5230\u4F4D\u65F6\u6536\u4EF6\u7BB1\u6982\u89C8\u7684\u5360\u4F4D\u2014\u20143 \u6761\u8109\u51B2\u6761\u66FF\u4EE3\u300C\u52A0\u8F7D\u300D\u7EAF\u6587\u5B57\uFF0C
		   \u8109\u51B2\u53EA\u52A8 opacity\uFF08\u4E0D\u89E6\u53D1\u5E03\u5C40\uFF09\uFF0C\u5BBD\u5DEE 100/70/45% \u7531\u884C\u5185\u6837\u5F0F\u7ED9 */
		.bt-skeleton { height: 12px; border-radius: 6px; background: var(--bt-hover);
		  animation: bt-pulse var(--bt-pulse-dur) var(--bt-ease) infinite; }
		@keyframes bt-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .4; } }
		/* \u52A8\u6548\u964D\u7EA7\uFF1A\u7CFB\u7EDF\u58F0\u660E\u51CF\u5C11\u52A8\u6548\u65F6\uFF0C\u8109\u51B2/\u5F3A\u8C03\u6761\u5C55\u5F00\u5168\u90E8\u505C\u7528\uFF08\u5168\u4ED3\u9996\u6279 @keyframes \u7684\u5B88\u536B\uFF09 */
		@media (prefers-reduced-motion: reduce) {
		  .bt-skeleton { animation: none; opacity: .55; }
		  .bt-pending-unread::before { animation: none; }
		}
		@container (max-width: 430px) {
		  .bt-fsess-act { flex-wrap: wrap; }
		}
		@container (max-width: 430px) {
		  .tk-mxr { grid-template-columns: minmax(0, auto) auto auto; }
		  .tk-mstat { display: none; }
		}
		`;
		async function getState(sessionId) {
		  const qs = typeof sessionId === "string" && sessionId !== "" ? `?sessionId=${encodeURIComponent(sessionId)}` : "";
		  const res = await fetch(`/dsh-takeover/state${qs}`, { cache: "no-store" });
		  const body = await res.json();
		  if (!res.ok || "error" in body) throw new Error("error" in body ? body.error : `HTTP ${res.status}`);
		  return body;
		}
		async function post(path, body) {
		  const res = await fetch(path, {
		    method: "POST",
		    headers: { "content-type": "application/json" },
		    body: JSON.stringify(body)
		  });
		  const data = await res.json();
		  if (!res.ok || "error" in data) {
		    const msg = "error" in data ? data.error : `HTTP ${res.status}`;
		    const raw = data;
		    const code = typeof raw["code"] === "string" && raw["code"] !== "" ? raw["code"] : void 0;
		    throw codedError(code, msg);
		  }
		  return data;
		}
		async function getJson(url) {
		  const res = await fetch(url, { cache: "no-store" });
		  if (!res.ok) {
		    let msg = `HTTP ${res.status}`;
		    try {
		      const b = await res.json();
		      if (typeof b.error === "string" && b.error !== "") msg = b.error;
		    } catch {
		    }
		    throw new Error(msg);
		  }
		  return await res.json();
		}
		function copyText(text) {
		  const nav = globalThis.navigator;
		  if (nav?.clipboard?.writeText !== void 0) return nav.clipboard.writeText(text);
		  return new Promise((resolve, reject) => {
		    try {
		      const ta = document.createElement("textarea");
		      ta.value = text;
		      ta.style.position = "fixed";
		      ta.style.opacity = "0";
		      document.body.appendChild(ta);
		      ta.select();
		      const ok = document.execCommand("copy");
		      ta.remove();
		      if (ok) resolve();
		      else reject(new Error("execCommand copy failed"));
		    } catch (e) {
		      reject(e);
		    }
		  });
		}
		function fmtTime(iso, lang) {
		  const d = new Date(iso);
		  if (Number.isNaN(d.getTime())) return iso;
		  const pad = (n) => String(n).padStart(2, "0");
		  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
		  const now = /* @__PURE__ */ new Date();
		  const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
		  if (sameDay) return hm;
		  return lang === "en" ? `${d.getMonth() + 1}/${d.getDate()} ${hm}` : `${d.getMonth() + 1}\u6708${d.getDate()}\u65E5 ${hm}`;
		}
		function safeLocalStorage() {
		  try {
		    const s = globalThis.localStorage;
		    if (s === null || typeof s !== "object") return null;
		    const store = s;
		    const probe = "__dsh_takeover_probe__";
		    store.setItem(probe, probe);
		    store.removeItem(probe);
		    return store;
		  } catch {
		    return null;
		  }
		}
		function downloadText(filename, text, mime = "text/markdown;charset=utf-8") {
		  const blob = new Blob([text], { type: mime });
		  const url = URL.createObjectURL(blob);
		  const a = document.createElement("a");
		  a.href = url;
		  a.download = filename;
		  document.body.appendChild(a);
		  a.click();
		  a.remove();
		  window.setTimeout(() => {
		    URL.revokeObjectURL(url);
		  }, 1e3);
		}
		function exportStamp(d = /* @__PURE__ */ new Date()) {
		  const pad = (n) => String(n).padStart(2, "0");
		  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
		}
		function isCount(v) {
		  return typeof v === "number" && Number.isFinite(v) && v >= 0;
		}
		function extrasOf(state) {
		  const v = state.extras;
		  return v !== null && typeof v === "object" ? v : {};
		}
		function rejectionCount(state) {
		  const r = state?.rejections;
		  if (!r) return 0;
		  return r.live.length + (r.persistedTotal || 0);
		}
		function rejectionTitle(state) {
		  const r = state?.rejections;
		  if (!r) return "";
		  const byStage = /* @__PURE__ */ new Map();
		  for (const e of r.persisted) byStage.set(`${e.stage}/${e.reason}`, (byStage.get(`${e.stage}/${e.reason}`) ?? 0) + 1);
		  for (const l of r.live) byStage.set(`read/${l.reason}`, (byStage.get(`read/${l.reason}`) ?? 0) + 1);
		  const parts = [...byStage.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k}\xD7${n}`);
		  return parts.join("\u3001");
		}
		function envelopeCharsOf(state) {
		  const top = state;
		  const extra = extrasOf(state);
		  for (const c of [extra.envelopeChars, top.envelopeChars]) {
		    if (isCount(c)) return c;
		  }
		  for (const env of [extra.envelope, top.envelope]) {
		    if (env !== null && typeof env === "object") {
		      const chars = env.chars;
		      if (isCount(chars)) return chars;
		    }
		  }
		  return null;
		}
		function coverageTextOf(state) {
		  const top = state;
		  const extra = extrasOf(state);
		  for (const c of [extra.coverage, top.coverage]) {
		    if (typeof c === "string") {
		      const s = c.trim();
		      if (s !== "") return s;
		    } else if (c !== null && typeof c === "object") {
		      const o = c;
		      if (isCount(o.statements) && isCount(o.marked) && isCount(o.unmarked)) {
		        return `${o.marked}/${o.statements}`;
		      }
		      const x = isCount(o.done) ? o.done : isCount(o.x) ? o.x : null;
		      const y = isCount(o.total) ? o.total : isCount(o.y) ? o.y : null;
		      if (x !== null && y !== null) return `${x}/${y}`;
		    }
		  }
		  return null;
		}
		function contextHealthOf(state) {
		  if (state === null) return null;
		  const raw = state.contextHealth;
		  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return null;
		  const o = raw;
		  const level = o["level"];
		  if (level !== "ok" && level !== "warn" && level !== "critical" && level !== "unknown") return null;
		  const basis = typeof o["basis"] === "string" ? o["basis"] : "";
		  const triggers = Array.isArray(o["triggers"]) ? o["triggers"].filter((x) => typeof x === "string" && x !== "") : [];
		  const ratio = typeof o["ratio"] === "number" && Number.isFinite(o["ratio"]) && o["ratio"] >= 0 ? o["ratio"] : void 0;
		  const action = o["action"] === "lifeboat" || o["action"] === "deposit" ? o["action"] : null;
		  return { level, ratio, basis, triggers, action };
		}
		function escHtml2(v) {
		  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
		}
		function absTime(iso) {
		  const d = new Date(iso);
		  if (Number.isNaN(d.getTime())) return iso;
		  const pad = (n) => String(n).padStart(2, "0");
		  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
		}
		function reportWords(lang) {
		  const d = DICTS[lang];
		  const w = (key) => d[key] ?? key;
		  return {
		    title: w("reportTitle"),
		    subtitle: w("reportSubtitle"),
		    generated: w("reportGenerated"),
		    note: w("reportNote"),
		    statPending: w("reportStatPending"),
		    statArchived: w("reportStatArchived"),
		    statProviders: w("reportStatProviders"),
		    sectionInbox: w("inboxTitle"),
		    sectionMatrix: w("matrixTitle"),
		    pendingEmpty: w("reportPendingEmpty"),
		    skipped: w("reportSkipped"),
		    labelFrom: w("reportLabelFrom"),
		    labelProject: w("reportLabelProject"),
		    labelTime: w("reportLabelTime"),
		    labelPreview: w("reportLabelPreview"),
		    previewEmpty: w("previewEmpty"),
		    sessionsCount: w("sessionsCount"),
		    sessionsProbeFail: w("sessionsProbeFail"),
		    unsupported: w("unsupported"),
		    unsupportedNote: w("unsupportedNote"),
		    pillOk: w("pillOk"),
		    pillNo: w("pillNo"),
		    disabled: w("reportDisabled"),
		    unknownSource: w("unknownSource")
		  };
		}
		var REPORT_CSS = `
		:root { color-scheme: light; }
		* { box-sizing: border-box; }
		body { margin: 0; background: #f4f5fb; color: #1e293b;
		  font: 14px/1.65 system-ui, -apple-system, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif; }
		.rt-hero { background: linear-gradient(135deg, #6366F1, #8B5CF6); color: #fff; padding: 34px 28px 28px; }
		.rt-hero h1 { margin: 0; font-size: 22px; letter-spacing: .01em; overflow-wrap: anywhere; }
		.rt-sub { margin: 6px 0 0; font-size: 13.5px; opacity: .85; }
		.rt-meta { margin: 14px 0 0; font-size: 12px; opacity: .78; }
		.rt-main { max-width: 860px; margin: 0 auto; padding: 22px 20px 8px; display: flex; flex-direction: column; gap: 16px; }
		.rt-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
		.rt-stat { background: #fff; border: 1px solid rgba(99,102,241,.18); border-radius: 12px; padding: 14px 16px;
		  display: flex; flex-direction: column; gap: 2px; box-shadow: 0 1px 2px rgba(30,41,59,.06); }
		.rt-stat-n { font-size: 24px; font-weight: 700; color: #4f46e5; }
		.rt-stat-label { font-size: 12px; color: #64748b; }
		.rt-note { margin: 0; font-size: 12px; line-height: 1.7; color: #64748b; background: rgba(99,102,241,.06);
		  border: 1px solid rgba(99,102,241,.16); border-radius: 10px; padding: 10px 14px; }
		.rt-card { background: #fff; border: 1px solid rgba(30,41,59,.08); border-radius: 12px; padding: 16px 18px; }
		.rt-card h2 { margin: 0 0 12px; font-size: 15px; color: #312e81; }
		.rt-empty { color: #64748b; font-size: 13px; background: rgba(127,127,127,.07); border-radius: 8px; padding: 12px 14px; }
		.rt-warn { color: #b45309; font-size: 12.5px; line-height: 1.6; background: rgba(251,191,36,.13);
		  border-radius: 8px; padding: 10px 14px; margin: 0 0 10px; overflow-wrap: anywhere; }
		.rt-pcard { border: 1px solid rgba(30,41,59,.08); border-radius: 10px; padding: 12px 14px; }
		.rt-pcard + .rt-pcard { margin-top: 10px; }
		.rt-ptitle { margin: 0 0 4px; font-weight: 600; font-size: 14px; overflow-wrap: anywhere; }
		.rt-pid { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px;
		  font-weight: 500; color: #6366F1; background: rgba(99,102,241,.08); border-radius: 6px; padding: 1px 7px; margin-left: 6px; }
		.rt-pmeta { margin: 0 0 8px; font-size: 12px; color: #64748b; display: flex; flex-wrap: wrap; gap: 2px 14px; }
		.rt-plabel { font-size: 11px; opacity: .82; margin-right: 3px; }
		.rt-preview { margin-top: 2px; padding: 8px 12px; border-left: 3px solid #6366F1; background: #f8f9ff;
		  border-radius: 0 8px 8px 0; }
		.rt-preview-body { font-size: 12.5px; white-space: pre-wrap; overflow-wrap: anywhere; }
		.rt-mrow { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; padding: 7px 2px;
		  border-bottom: 1px dashed rgba(30,41,59,.1); font-size: 13px; }
		.rt-mrow:last-child { border-bottom: none; }
		.rt-mrow-off { opacity: .55; }
		.rt-mname { font-weight: 600; min-width: 140px; }
		.rt-mid { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; color: #94a3b8; }
		.rt-pill { font-size: 11px; font-weight: 600; border-radius: 999px; padding: 1px 10px; white-space: nowrap; }
		.rt-pill-ok { color: #15803d; background: rgba(21,128,61,.1); border: 1px solid rgba(21,128,61,.35); }
		.rt-pill-no { color: #b45309; background: rgba(180,83,9,.1); border: 1px solid rgba(180,83,9,.35); }
		.rt-mstat { color: #64748b; font-size: 12px; }
		.rt-mnote { flex-basis: 100%; color: #b45309; font-size: 11px; line-height: 1.55; overflow-wrap: anywhere; }
		.rt-foot { text-align: center; color: #94a3b8; font-size: 11.5px; padding: 14px 0 30px; }
		@media (max-width: 560px) { .rt-stats { grid-template-columns: 1fr; } }
		`;
		function buildReportHtml(state, words, lang, generatedAt) {
		  const esc = escHtml2;
		  const enabled = state.providers.filter((p) => p.enabled).length;
		  const statCards = `<div class="rt-stat"><span class="rt-stat-n">${state.pending.length}</span><span class="rt-stat-label">${esc(words.statPending)}</span></div><div class="rt-stat"><span class="rt-stat-n">${state.archivedCount}</span><span class="rt-stat-label">${esc(words.statArchived)}</span></div><div class="rt-stat"><span class="rt-stat-n">${enabled}/${state.providers.length}</span><span class="rt-stat-label">${esc(words.statProviders)}</span></div>`;
		  const inboxFlags = (state.inboxError !== void 0 && state.inboxError !== "" ? `<div class="rt-warn">${esc(state.inboxError)}</div>` : "") + (state.pendingSkipped > 0 ? `<div class="rt-warn">${esc(interpolate(words.skipped, { n: state.pendingSkipped }))}</div>` : "");
		  const pendingCards = state.pending.map((p) => {
		    const title = displayTitleOf(p);
		    const idChip = `<span class="rt-pid">${esc(p.id)}</span>`;
		    const project = p.project !== "" ? `<span><span class="rt-plabel">${esc(words.labelProject)}</span>${esc(p.project)}</span>` : "";
		    const previewBody = p.preview !== "" ? p.preview : words.previewEmpty;
		    return `<div class="rt-pcard"><p class="rt-ptitle">${esc(title)}${idChip}</p><p class="rt-pmeta"><span><span class="rt-plabel">${esc(words.labelFrom)}</span>${esc(PROVIDER_LABEL[p.agent] ?? (p.agent === "" ? words.unknownSource : p.agent))}</span>` + project + `<span><span class="rt-plabel">${esc(words.labelTime)}</span>${esc(absTime(p.pushedAt))}</span></p><div class="rt-preview"><span class="rt-plabel">${esc(words.labelPreview)}</span><div class="rt-preview-body">${esc(previewBody)}</div></div></div>`;
		  }).join("");
		  const inboxBody = state.pending.length === 0 ? `<div class="rt-empty">${esc(words.pendingEmpty)}</div>` : pendingCards;
		  const matrixRows = state.providers.map((r) => {
		    const label = PROVIDER_LABEL[r.name] ?? r.name;
		    const stat = r.supported ? r.sessions >= 0 ? interpolate(words.sessionsCount, { n: r.sessions }) : words.sessionsProbeFail : r.note !== "" ? interpolate(words.unsupportedNote, { note: r.note }) : words.unsupported;
		    const note = r.supported && r.note !== "" ? `<span class="rt-mnote">${esc(r.note)}</span>` : "";
		    return `<div class="rt-mrow${r.enabled ? "" : " rt-mrow-off"}"><span class="rt-mname">${esc(label)}</span><span class="rt-mid">${esc(r.name)}</span><span class="rt-pill ${r.supported ? "rt-pill-ok" : "rt-pill-no"}">${esc(r.supported ? words.pillOk : words.pillNo)}</span><span class="rt-mstat">${esc(stat)}${r.enabled ? "" : ` \xB7 ${esc(words.disabled)}`}</span>` + note + `</div>`;
		  }).join("");
		  return `<!DOCTYPE html>
		<html lang="${lang}">
		<head>
		<meta charset="utf-8">
		<meta name="viewport" content="width=device-width, initial-scale=1">
		<title>${esc(words.title)} \xB7 ${esc(generatedAt)}</title>
		<style>${REPORT_CSS}</style>
		</head>
		<body>
		<header class="rt-hero">
		<h1>${esc(words.title)}</h1>
		<p class="rt-sub">${esc(words.subtitle)}</p>
		<p class="rt-meta">${esc(interpolate(words.generated, { n: generatedAt }))} \xB7 dsh-takeover</p>
		</header>
		<main class="rt-main">
		<div class="rt-stats">${statCards}</div>
		<p class="rt-note">${esc(words.note)}</p>
		<section class="rt-card">
		<h2>${esc(words.sectionInbox)}</h2>
		${inboxFlags}
		${inboxBody}
		</section>
		<section class="rt-card">
		<h2>${esc(words.sectionMatrix)}</h2>
		${matrixRows}
		</section>
		</main>
		<footer class="rt-foot">dsh-takeover \xB7 handoff: 1</footer>
		</body>
		</html>
		`;
		}
		function PendingList({ rows, query, home, t, lang, onExport, onChainFilter, onTakeInbox, takeBusyId, onDismiss, dismissBusyId, pins, onPin, onUnpin, pinBusyId, includeBody, onToggleIncludeBody, bodyHits, bodyBusy, bodyErr, machineName, cursorId, onVisibleRows }) {
		  const [store] = (0, import_react.useState)(safeLocalStorage);
		  const [seen, setSeen] = (0, import_react.useState)(() => loadSeenSet(store, seenStorageKey(home)));
		  const [openIds, setOpenIds] = (0, import_react.useState)(/* @__PURE__ */ new Set());
		  (0, import_react.useEffect)(() => {
		    setSeen(loadSeenSet(store, seenStorageKey(home)));
		  }, [store, home]);
		  const markSeen = (ids) => {
		    setSeen((prev) => {
		      const fresh = ids.filter((id) => !prev.has(id));
		      if (fresh.length === 0) return prev;
		      const next = new Set(prev);
		      for (const id of fresh) next.add(id);
		      queueMicrotask(() => saveSeenSet(store, seenStorageKey(home), next));
		      return next;
		    });
		  };
		  const toggleOpen = (id) => {
		    setOpenIds((prev) => {
		      const next = new Set(prev);
		      if (next.has(id)) next.delete(id);
		      else next.add(id);
		      return next;
		    });
		    markSeen([id]);
		  };
		  const toggleGroup = (g) => {
		    const willOpen = !openIds.has(g.key);
		    setOpenIds((prev) => {
		      const next = new Set(prev);
		      if (next.has(g.key)) next.delete(g.key);
		      else next.add(g.key);
		      return next;
		    });
		    if (willOpen) markSeen(g.rows.map((r) => r.id));
		  };
		  const [sourceSel, setSourceSel] = (0, import_react.useState)(null);
		  const [newOnly, setNewOnly] = (0, import_react.useState)(false);
		  const selfName = typeof machineName === "string" ? machineName : "";
		  const bucketOfRow = (p) => selfName !== "" ? addressBucketOf(p, selfName) : "any";
		  const mineCount = selfName !== "" ? rows.filter((p) => bucketOfRow(p) === "mine").length : 0;
		  const othersCount = selfName !== "" ? rows.filter((p) => bucketOfRow(p) === "others").length : 0;
		  const [mineOnly, setMineOnly] = (0, import_react.useState)(false);
		  const newIds = new Set(newIdsOf(rows, seen));
		  const newOrOpen = /* @__PURE__ */ new Set([...newIds, ...openIds]);
		  const bucketRows = mineOnly ? rows.filter((p) => bucketOfRow(p) === "mine") : rows;
		  const bodySearchActive = includeBody && query.trim() !== "" && bodyHits !== null;
		  const filtered = bodySearchActive ? filterPending(bucketRows, "", (a) => PROVIDER_LABEL[a] ?? (a === "" ? t("unknownSource") : a), sourceSel, newOnly ? newOrOpen : null).filter((p) => bodyHits.has(p.id)) : filterPending(
		    bucketRows,
		    query,
		    (a) => PROVIDER_LABEL[a] ?? (a === "" ? t("unknownSource") : a),
		    sourceSel,
		    newOnly ? newOrOpen : null
		  );
		  const mineRank = (p) => bucketOfRow(p) === "mine" ? 0 : 1;
		  const pinRank = new Map(pins.map((id, i) => [id, i]));
		  const pinSet = new Set(pins);
		  const mineSorted = [...filtered].sort((a, b) => mineRank(a) - mineRank(b));
		  const visible = pins.length > 0 ? [...mineSorted].sort((a, b) => {
		    const ra = pinRank.get(a.id);
		    const rb = pinRank.get(b.id);
		    if (ra !== void 0 && rb !== void 0) return ra - rb;
		    if (ra !== void 0) return -1;
		    if (rb !== void 0) return 1;
		    return 0;
		  }) : mineSorted;
		  const lowRows = visible.filter((r) => r.lowInfo === true);
		  const mainRows = visible.filter((r) => r.lowInfo !== true);
		  const groups = groupAdjacent(mainRows);
		  const facets = sourceFacets(rows);
		  const lowOpen = openIds.has("bt-lowinfo");
		  (0, import_react.useEffect)(() => {
		    onVisibleRows?.([...mainRows, ...lowOpen ? lowRows : []]);
		  });
		  const chip = (label, count, on, onClick, key) => (0, import_react.createElement)(
		    "button",
		    {
		      key,
		      className: `bt-chip${on ? " bt-chip-on" : ""}`,
		      "aria-pressed": on,
		      onClick,
		      type: "button"
		    },
		    (0, import_react.createElement)("span", { className: "bt-chip-label" }, label),
		    (0, import_react.createElement)("span", { className: "bt-chip-count" }, String(count))
		  );
		  const agentLabel = (a) => PROVIDER_LABEL[a] ?? (a === "" ? t("unknownSource") : a);
		  const chipBar = (0, import_react.createElement)(
		    "div",
		    { className: "bt-chips", role: "group", "aria-label": t("chipSourceAria") },
		    chip(t("chipAll"), rows.length, sourceSel === null, () => setSourceSel(null), "chip-all"),
		    ...facets.map((f) => chip(
		      agentLabel(f.agent),
		      f.count,
		      sourceSel === f.agent,
		      () => setSourceSel(sourceSel === f.agent ? null : f.agent),
		      "chip-" + f.agent
		    ))
		  );
		  const lowInfoNode = (low) => {
		    const key = "bt-lowinfo";
		    const open = openIds.has(key);
		    const hasNew = low.some((r) => !seen.has(r.id));
		    const toggle = () => {
		      setOpenIds((prev) => {
		        const nx = new Set(prev);
		        if (nx.has(key)) nx.delete(key);
		        else nx.add(key);
		        return nx;
		      });
		      if (!open) markSeen(low.map((r) => r.id));
		    };
		    return (0, import_react.createElement)(
		      "div",
		      { key, className: "bt-group" },
		      (0, import_react.createElement)(
		        "div",
		        {
		          className: `bt-pending${open ? " bt-pending-open" : ""}`,
		          role: "button",
		          tabIndex: 0,
		          "aria-expanded": open,
		          "aria-label": t("groupAria", { title: t("lowInfoGroup", { n: low.length }), n: low.length }),
		          onClick: toggle,
		          onKeyDown: (e) => {
		            if (e.key === "Enter" || e.key === " ") {
		              e.preventDefault();
		              toggle();
		            }
		          }
		        },
		        (0, import_react.createElement)("span", { className: "bt-tag bt-tag-lowinfo" }, t("lowInfoBadge")),
		        (0, import_react.createElement)("span", { className: "bt-pending-title" }, t("lowInfoGroup", { n: low.length })),
		        hasNew ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-new" }, t("newBadge")) : null,
		        (0, import_react.createElement)("span", { className: "bt-pending-chev", "aria-hidden": true }, "\u25B8")
		      ),
		      open ? low.map((r) => rowNode(r, true)) : null
		    );
		  };
		  const rowNode = (p, inGroup) => {
		    const open = openIds.has(p.id);
		    const isNew = !seen.has(p.id);
		    const bucket = bucketOfRow(p);
		    const pointed = pointedMachineOf(p.to);
		    const isCursor = cursorId === p.id;
		    return (0, import_react.createElement)(
		      "div",
		      { key: p.id, className: inGroup ? "bt-pending-member" : void 0 },
		      (0, import_react.createElement)(
		        "div",
		        {
		          className: `bt-pending${open ? " bt-pending-open" : ""}${isNew ? " bt-pending-unread" : ""}${isCursor ? " bt-pending-cursor" : ""}`,
		          title: p.id,
		          "data-pending-id": p.id,
		          role: "button",
		          tabIndex: 0,
		          "aria-expanded": open,
		          onClick: () => {
		            toggleOpen(p.id);
		          },
		          onKeyDown: (e) => {
		            if (e.key === "Enter" || e.key === " ") {
		              e.preventDefault();
		              toggleOpen(p.id);
		            }
		          }
		        },
		        (0, import_react.createElement)("span", { className: "bt-pend-icon" }, (0, import_react.createElement)(ProviderIcon, { name: p.agent, size: 22 })),
		        (0, import_react.createElement)(
		          "span",
		          { className: "bt-pend-main" },
		          (0, import_react.createElement)(
		            "span",
		            { className: "bt-pend-line1" },
		            (0, import_react.createElement)("span", { className: "bt-pending-title", title: p.id }, displayTitleOf(p)),
		            // 未读态已由行首强调条表达；「新」徽标只留给 1 小时内的新卡（防满屏 amber 噪音）
		            isNew && Date.now() - Date.parse(p.pushedAt) < 36e5 ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-new" }, t("newBadge")) : null,
		            // 置顶徽标（0.26 triage 接线）：pins 集合在场的行出标（排序已置顶优先）
		            pinSet.has(p.id) ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-group", title: t("pinBadgeTitle") }, t("pinBadge")) : null,
		            // 点名徽标（0.26 第三波接线 /sendto 三桶）：mine=点名本机（排序已浮最前）、
		            // others=别机点名（不冒领，卡面 to 可查）；any 桶不打标
		            bucket === "mine" ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-group", title: t("mineBadgeTitle", { name: pointed !== "" ? pointed : selfName }) }, t("mineBadge")) : bucket === "others" ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-lowinfo", title: t("othersBadgeTitle", { name: pointed }) }, t("othersBadge")) : null,
		            p.lowInfo === true ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-lowinfo" }, t("lowInfoBadge")) : null,
		            // 接力链徽标（展示位；过滤入口在展开态「只看此链」——行内不嵌交互，ARIA 禁则同前）
		            p.supersedes !== void 0 ? (0, import_react.createElement)("span", {
		              className: "bt-tag bt-tag-group",
		              title: t("chainBadgeTitle", { id: p.supersedes })
		            }, t("chainBadge", { id: p.supersedes.length > 16 ? `${p.supersedes.slice(0, 16)}\u2026` : p.supersedes })) : null,
		            (0, import_react.createElement)("span", { className: "bt-pend-time" }, p.pushedAt === "" ? t("noTime") : fmtTime(p.pushedAt, lang))
		          ),
		          (0, import_react.createElement)(
		            "span",
		            {
		              className: "bt-pend-meta",
		              title: `${t("from", { name: "" }).trim()} \xB7 ${t("project", { name: "" }).trim()} \xB7 ${t("idLabel", { id: "" }).trim()}`
		            },
		            (0, import_react.createElement)("span", { className: "bt-pend-src" }, agentLabel(p.agent)),
		            p.project !== "" ? (0, import_react.createElement)("span", { className: "bt-pend-dot" }, "\xB7") : null,
		            p.project !== "" ? (0, import_react.createElement)("span", null, p.project) : null,
		            (0, import_react.createElement)("span", { className: "bt-pend-dot" }, "\xB7"),
		            (0, import_react.createElement)("span", { className: "bt-pend-id" }, p.id)
		          )
		        ),
		        (0, import_react.createElement)("span", { className: "bt-pending-chev", "aria-hidden": true }, "\u25B8")
		      ),
		      open ? (0, import_react.createElement)(
		        "div",
		        { className: "bt-preview", onClick: (e) => e.stopPropagation() },
		        (0, import_react.createElement)("span", null, p.preview !== "" ? p.preview : t("previewEmpty")),
		        // 正文命中行摘要（0.26 triage 接线）：服务端全文检索命中该卡时给命中行，扫一眼定位
		        bodyHits !== null && (bodyHits.get(p.id)?.length ?? 0) > 0 ? (0, import_react.createElement)(
		          "span",
		          { className: "bt-sub" },
		          `${t("bodyHitLabel")}\uFF1A${(bodyHits.get(p.id) ?? []).slice(0, 3).join(" / ")}`
		        ) : null,
		        (0, import_react.createElement)(
		          "span",
		          { className: "bt-preview-actions" },
		          (0, import_react.createElement)("span", { className: "bt-preview-hint" }, t("previewHint")),
		          p.supersedes !== void 0 ? (0, import_react.createElement)("button", {
		            className: "bt-btn",
		            onClick: () => {
		              setSourceSel(null);
		              setNewOnly(false);
		              onChainFilter(p.supersedes);
		            },
		            title: t("chainFilterTitle", { id: p.supersedes })
		          }, t("chainFilterBtn")) : null,
		          (0, import_react.createElement)(
		            "button",
		            {
		              className: "bt-btn",
		              disabled: takeBusyId !== null,
		              onClick: () => {
		                onTakeInbox(p);
		              },
		              title: isCursor ? `${t("inboxTakeTitle")}\uFF08Enter\uFF09` : t("inboxTakeTitle")
		            },
		            takeBusyId === p.id ? t("deliveringBtn") : t("inboxTakeBtn"),
		            // 键盘语法（0.27 功能10）：光标行的取件钮旁标 ↵——Enter 与本钮共用同一 handler
		            isCursor ? (0, import_react.createElement)("span", { className: "tk-navkey", "aria-hidden": true }, "\u21B5") : null
		          ),
		          // 置顶 / 取消置顶（0.26 triage 接线）：幂等本机视图动作，POST pin/unpin 端点
		          (0, import_react.createElement)("button", {
		            className: "bt-btn",
		            disabled: pinBusyId !== null,
		            onClick: () => {
		              if (pinSet.has(p.id)) onUnpin(p);
		              else onPin(p);
		            },
		            title: pinSet.has(p.id) ? t("unpinBtnTitle") : t("pinBtnTitle")
		          }, pinBusyId === p.id ? t("pinBusyBtn") : pinSet.has(p.id) ? t("unpinBtn") : t("pinBtn")),
		          (0, import_react.createElement)("button", {
		            className: "bt-btn",
		            onClick: () => {
		              onExport(p);
		            },
		            title: t("exportCardTitle")
		          }, t("exportCard")),
		          (0, import_react.createElement)("button", {
		            className: "bt-btn",
		            disabled: dismissBusyId !== null,
		            onClick: () => {
		              onDismiss(p);
		            },
		            title: t("dismissTitle")
		          }, dismissBusyId === p.id ? t("dismissingBtn") : t("dismissBtn"))
		        )
		      ) : null
		    );
		  };
		  const groupNode = (g) => {
		    const open = openIds.has(g.key);
		    const hasNew = g.rows.some((r) => !seen.has(r.id));
		    const head = g.rows[0];
		    return (0, import_react.createElement)(
		      "div",
		      { key: g.key, className: "bt-group" },
		      (0, import_react.createElement)(
		        "div",
		        {
		          className: `bt-pending${open ? " bt-pending-open" : ""}`,
		          title: g.rows.map((r) => r.id).join(" \xB7 "),
		          role: "button",
		          tabIndex: 0,
		          "aria-expanded": open,
		          "aria-label": t("groupAria", { title: g.title, n: g.rows.length }),
		          onClick: () => {
		            toggleGroup(g);
		          },
		          onKeyDown: (e) => {
		            if (e.key === "Enter" || e.key === " ") {
		              e.preventDefault();
		              toggleGroup(g);
		            }
		          }
		        },
		        (0, import_react.createElement)("span", { className: "bt-pend-icon" }, (0, import_react.createElement)(ProviderIcon, { name: g.agent, size: 22 })),
		        (0, import_react.createElement)(
		          "span",
		          { className: "bt-pend-main" },
		          (0, import_react.createElement)(
		            "span",
		            { className: "bt-pend-line1" },
		            (0, import_react.createElement)("span", { className: "bt-pending-title" }, g.title),
		            (0, import_react.createElement)("span", { className: "bt-tag bt-tag-group" }, t("groupCount", { n: g.rows.length })),
		            hasNew ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-new" }, t("newBadge")) : null,
		            head !== void 0 ? (0, import_react.createElement)("span", { className: "bt-pend-time" }, head.pushedAt === "" ? t("noTime") : fmtTime(head.pushedAt, lang)) : null
		          ),
		          (0, import_react.createElement)(
		            "span",
		            {
		              className: "bt-pend-meta",
		              title: t("from", { name: "" }).trim()
		            },
		            (0, import_react.createElement)("span", { className: "bt-pend-src" }, agentLabel(g.agent))
		          )
		        ),
		        (0, import_react.createElement)("span", { className: "bt-pending-chev", "aria-hidden": true }, "\u25B8")
		      ),
		      open ? g.rows.map((r) => rowNode(r, true)) : null
		    );
		  };
		  return (0, import_react.createElement)(
		    "div",
		    { className: "bt-rows" },
		    // 筛选行：未读开关（复选框，独立语义）、含正文开关（0.26 triage：服务端全文检索）
		    // 与来源 chips 同行排布——省一行竖向空间
		    (0, import_react.createElement)(
		      "div",
		      { className: "bt-filterrow" },
		      (0, import_react.createElement)(
		        "label",
		        { className: "bt-newonly" },
		        (0, import_react.createElement)("input", {
		          type: "checkbox",
		          checked: newOnly,
		          "aria-label": t("newOnlyAria"),
		          onChange: () => setNewOnly((v) => !v)
		        }),
		        (0, import_react.createElement)("span", null, t("newOnlyChip")),
		        (0, import_react.createElement)("span", { className: "bt-chip-count" }, String(newIds.size))
		      ),
		      (0, import_react.createElement)(
		        "label",
		        { className: "bt-newonly" },
		        (0, import_react.createElement)("input", {
		          type: "checkbox",
		          checked: includeBody,
		          "aria-label": t("includeBodyAria"),
		          title: t("includeBodyTitle"),
		          onChange: onToggleIncludeBody
		        }),
		        (0, import_react.createElement)("span", null, t("includeBodyChip")),
		        bodyBusy ? (0, import_react.createElement)("span", { className: "bt-chip-count" }, "\u2026") : null
		      ),
		      // 点名给我开关（0.26 第三波接线 /sendto）：存在 machine: 点名卡才出现（无点名不占行）；
		      // others 桶计数缀在侧（不冒领但可见——别机投来的卡要知道它在等谁）
		      selfName !== "" && (mineCount > 0 || othersCount > 0) ? (0, import_react.createElement)(
		        "label",
		        { className: "bt-newonly" },
		        (0, import_react.createElement)("input", {
		          type: "checkbox",
		          checked: mineOnly,
		          "aria-label": t("mineChipAria"),
		          title: t("mineChipTitle", { name: selfName }),
		          onChange: () => setMineOnly((v) => !v)
		        }),
		        (0, import_react.createElement)("span", null, t("mineChip")),
		        (0, import_react.createElement)("span", { className: "bt-chip-count" }, String(mineCount))
		      ) : null,
		      chipBar
		    ),
		    bodyErr !== null ? (0, import_react.createElement)("div", { className: "bt-banner bt-banner-info" }, t("bodySearchFail", { error: bodyErr })) : null,
		    rows.length === 0 ? (0, import_react.createElement)("div", { className: "bt-banner bt-banner-info" }, t("emptyInbox")) : visible.length === 0 ? (0, import_react.createElement)("div", { className: "bt-banner bt-banner-info" }, t("filterEmpty")) : mainRows.length === 0 && lowRows.length > 0 ? lowInfoNode(lowRows) : [
		      ...groups.map((g) => g.rows.length > 1 ? groupNode(g) : rowNode(g.rows[0], false)),
		      lowRows.length > 0 ? lowInfoNode(lowRows) : null
		    ]
		  );
		}
		function historyTitleOf(r) {
		  const t = r.title.trim();
		  return t !== "" ? t : r.id;
		}
		var PREVIEW_FIELDS = [
		  { key: "goal", label: "previewFieldGoal" },
		  { key: "files", label: "previewFieldFiles" },
		  { key: "done", label: "previewFieldDone" },
		  { key: "remaining", label: "previewFieldRemaining" },
		  { key: "stopped", label: "previewFieldStopped" },
		  { key: "warnings", label: "previewFieldWarnings" }
		];
		function AnchorBlock({ anchor, t }) {
		  const lines = [
		    `${t("anchorHead")}\uFF1A${anchor.head ?? t("anchorNone")}`,
		    `${t("anchorBranch")}\uFF1A${anchor.branch === "" ? t("anchorNone") : anchor.branch}`,
		    `${t("anchorDirty")}\uFF1A${anchor.dirty.length === 0 ? t("anchorNone") : anchor.dirty.join("\u3001")}`,
		    `${t("anchorLastCmd")}\uFF1A${anchor.lastCommand === "" ? t("anchorNone") : anchor.lastCommand}`,
		    `${t("anchorLastOut")}\uFF1A${anchor.lastOutput === "" ? t("anchorNone") : anchor.lastOutput}`
		  ];
		  return (0, import_react.createElement)(
		    "div",
		    { className: "bt-anchor", "data-bt-anchor": "1" },
		    (0, import_react.createElement)("b", null, `${t("anchorTitle")}\uFF1A`),
		    lines.join("\n")
		  );
		}
		function RelayJumpBar({ t, ledger, onJump }) {
		  if (ledger === void 0 || ledger === null || typeof ledger !== "object") return null;
		  const chains = Array.isArray(ledger.chains) ? ledger.chains : [];
		  const allIds = /* @__PURE__ */ new Set();
		  for (const c of chains) {
		    for (const s of Array.isArray(c.steps) ? c.steps : []) {
		      if (typeof s.id === "string" && s.id !== "") allIds.add(s.id);
		    }
		  }
		  const links = [];
		  for (const c of chains) {
		    const cyclic = c.cycle === true;
		    for (const s of Array.isArray(c.steps) ? c.steps : []) {
		      const child = typeof s.id === "string" ? s.id : "";
		      for (const [other, broken] of [
		        [typeof s.supersedes === "string" ? s.supersedes : "", typeof s.brokenTo === "string" ? s.brokenTo : ""],
		        [typeof s.receiptFor === "string" ? s.receiptFor : "", ""]
		      ]) {
		        if (other === "" || child === "") continue;
		        const reason = cyclic ? t("relayCycleStop") : broken === other || !allIds.has(other) || !allIds.has(child) ? t("relayBadLink", { id: other }) : null;
		        links.push({ parent: other, child, reason });
		      }
		    }
		  }
		  if (links.length === 0) return null;
		  return (0, import_react.createElement)(
		    "div",
		    { className: "bt-relay-jump", "data-bt-relay-jump": "1" },
		    (0, import_react.createElement)("span", null, `${t("relayJumpTitle")}\uFF1A`),
		    ...links.map((l, i) => (0, import_react.createElement)(
		      "span",
		      { key: `rl-${i}`, style: { display: "inline-flex", gap: 4, alignItems: "center" } },
		      (0, import_react.createElement)("button", {
		        className: "bt-btn bt-btn-xs",
		        type: "button",
		        disabled: l.reason !== null,
		        title: l.reason ?? t("relayFromTitle", { id: l.parent }),
		        "data-bt-relay-from": l.parent,
		        onClick: () => onJump(l.parent)
		      }, `${t("relayFrom")} ${l.parent.slice(0, 12)}`),
		      (0, import_react.createElement)("span", { "aria-hidden": true }, "\u2190"),
		      (0, import_react.createElement)("button", {
		        className: "bt-btn bt-btn-xs",
		        type: "button",
		        disabled: l.reason !== null,
		        title: l.reason ?? t("relayToTitle", { id: l.child }),
		        "data-bt-relay-to": l.child,
		        onClick: () => onJump(l.child)
		      }, `${t("relayTo")} ${l.child.slice(0, 12)}`),
		      l.reason !== null ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-lowinfo", title: l.reason }, t("relayDisabled")) : null
		    ))
		  );
		}
		function HandoffPreview({ t, preview, busy, onCancel, onConfirm }) {
		  const [draft, setDraft] = (0, import_react.useState)(() => ({ ...preview.sections }));
		  const confirm = () => {
		    if (busy) return;
		    const out = {};
		    for (const f of PREVIEW_FIELDS) out[f.key] = draft[f.key] ?? "";
		    if (typeof draft["suggested"] === "string") out["suggested"] = draft["suggested"];
		    onConfirm(out);
		  };
		  return (0, import_react.createElement)(
		    "div",
		    { className: "bt-hp" },
		    (0, import_react.createElement)("div", { className: "bt-sub" }, t("hpHint")),
		    (0, import_react.createElement)(
		      "div",
		      { className: "bt-hp-grid" },
		      ...PREVIEW_FIELDS.map(
		        (f) => (0, import_react.createElement)(
		          "div",
		          { className: "bt-hp-field", key: f.key },
		          (0, import_react.createElement)("label", { htmlFor: `hp-${f.key}` }, t(f.label)),
		          (0, import_react.createElement)("textarea", {
		            id: `hp-${f.key}`,
		            "data-bt-preview-section": f.key,
		            value: draft[f.key] ?? "",
		            onChange: (e) => setDraft((prev) => ({ ...prev, [f.key]: e.target.value }))
		          })
		        )
		      )
		    ),
		    preview.anchor !== void 0 ? (0, import_react.createElement)(AnchorBlock, { anchor: preview.anchor, t }) : null,
		    (0, import_react.createElement)(
		      "div",
		      { className: "bt-hp-actions" },
		      (0, import_react.createElement)("button", {
		        className: "bt-btn",
		        "data-bt-preview-cancel": "1",
		        type: "button",
		        onClick: onCancel,
		        title: t("previewCancelTitle")
		      }, t("previewCancel")),
		      (0, import_react.createElement)("button", {
		        className: "bt-btn bt-btn-primary",
		        "data-bt-preview-confirm": "1",
		        type: "button",
		        disabled: busy,
		        onClick: confirm,
		        title: t("previewConfirmTitle")
		      }, busy ? t("previewBusy") : t("previewConfirm"))
		    )
		  );
		}
		function InboxHistory({ t, lang, archivedCount, onRestore, restoreBusyId, onJump }) {
		  const [open, setOpen] = (0, import_react.useState)(false);
		  const [rows, setRows] = (0, import_react.useState)(null);
		  const [total, setTotal] = (0, import_react.useState)(null);
		  const [busy, setBusy] = (0, import_react.useState)(false);
		  const [err, setErr] = (0, import_react.useState)(null);
		  const [openIds, setOpenIds] = (0, import_react.useState)(/* @__PURE__ */ new Set());
		  const load = () => {
		    if (busy) return;
		    setBusy(true);
		    void getJson("/dsh-takeover/history").then((v) => {
		      if (v.ok !== true) throw new Error(v.error);
		      const cards = Array.isArray(v.cards) ? v.cards : [];
		      setRows(cards.filter((c) => c !== null && typeof c === "object" && typeof c.id === "string"));
		      setTotal(typeof v.total === "number" ? v.total : cards.length);
		      setErr(null);
		      return void 0;
		    }).catch((e) => {
		      setErr(e instanceof Error ? e.message : String(e));
		    }).finally(() => setBusy(false));
		  };
		  const toggle = () => {
		    const next = !open;
		    setOpen(next);
		    if (next && rows === null) load();
		  };
		  const toggleRow = (id) => {
		    setOpenIds((prev) => {
		      const nx = new Set(prev);
		      if (nx.has(id)) nx.delete(id);
		      else nx.add(id);
		      return nx;
		    });
		  };
		  const count = total ?? archivedCount;
		  const continuedIds = new Set(
		    (rows ?? []).map((r) => typeof r.receiptFor === "string" && r.receiptFor !== "" ? r.receiptFor : "").filter((id) => id !== "")
		  );
		  const head = (0, import_react.createElement)(
		    "div",
		    {
		      className: `bt-history-head bt-pending${open ? " bt-pending-open" : ""}`,
		      role: "button",
		      tabIndex: 0,
		      "aria-expanded": open,
		      "aria-label": t("historyToggleAria"),
		      onClick: toggle,
		      onKeyDown: (e) => {
		        if (e.key === "Enter" || e.key === " ") {
		          e.preventDefault();
		          toggle();
		        }
		      }
		    },
		    (0, import_react.createElement)("span", { className: "bt-pend-icon", "aria-hidden": true }, "\u{1F558}"),
		    (0, import_react.createElement)("span", { className: "bt-pending-title" }, t("historyTitle")),
		    (0, import_react.createElement)("span", { className: "bt-tag bt-tag-group", title: t("historyBadgeTitle") }, String(count)),
		    (0, import_react.createElement)("span", { className: "bt-pending-chev", "aria-hidden": true }, "\u25B8")
		  );
		  const body = !open ? null : (0, import_react.createElement)(
		    "div",
		    { className: "bt-history-body" },
		    busy && rows === null ? (0, import_react.createElement)("div", { className: "bt-history-state" }, t("historyLoading")) : null,
		    err !== null ? (0, import_react.createElement)("div", { className: "bt-history-state bt-history-err" }, t("historyLoadFail", { error: err })) : null,
		    rows !== null && rows.length === 0 && err === null ? (0, import_react.createElement)("div", { className: "bt-banner bt-banner-info" }, t("historyEmpty")) : null,
		    rows !== null && rows.length > 0 ? rows.map((r) => {
		      const rowOpen = openIds.has(r.id);
		      return (0, import_react.createElement)(
		        "div",
		        { key: r.id, className: "bt-history-row-wrap" },
		        (0, import_react.createElement)(
		          "div",
		          {
		            className: `bt-history-row bt-pending${rowOpen ? " bt-pending-open" : ""}`,
		            title: r.id,
		            role: "button",
		            tabIndex: 0,
		            "aria-expanded": rowOpen,
		            onClick: () => toggleRow(r.id),
		            onKeyDown: (e) => {
		              if (e.key === "Enter" || e.key === " ") {
		                e.preventDefault();
		                toggleRow(r.id);
		              }
		            }
		          },
		          (0, import_react.createElement)(
		            "span",
		            { className: "bt-pend-main" },
		            (0, import_react.createElement)(
		              "span",
		              { className: "bt-pend-line1" },
		              (0, import_react.createElement)("span", { className: "bt-pending-title", title: r.id }, historyTitleOf(r)),
		              // 延续回执标记（0.26）：本卡是回执卡 → 「延续回执」；本卡已被延续（存在指向它的回执）→ 「已延续」
		              typeof r.receiptFor === "string" && r.receiptFor !== "" ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-group", title: t("receiptForTitle", { id: r.receiptFor }) }, t("receiptForBadge")) : null,
		              continuedIds.has(r.id) ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-group", title: t("receiptContinuedTitle") }, t("receiptContinued")) : null,
		              (0, import_react.createElement)("span", { className: "bt-pend-time" }, r.pushed_at === "" ? t("noTime") : fmtTime(r.pushed_at, lang))
		            ),
		            (0, import_react.createElement)(
		              "span",
		              { className: "bt-pend-meta" },
		              (0, import_react.createElement)("span", { className: "bt-history-stop" }, r.stopped !== "" ? r.stopped : t("historyStopEmpty"))
		            )
		          ),
		          (0, import_react.createElement)("span", { className: "bt-pending-chev", "aria-hidden": true }, "\u25B8")
		        ),
		        rowOpen ? (0, import_react.createElement)(
		          "div",
		          { className: "bt-preview" },
		          (0, import_react.createElement)(
		            "span",
		            null,
		            (0, import_react.createElement)("b", null, `${t("historyStopLabel")}\uFF1A`),
		            r.stopped !== "" ? r.stopped : t("previewEmpty"),
		            r.supersedes !== void 0 && r.supersedes !== "" ? (0, import_react.createElement)("span", null, `\u3000${t("historyChainLabel")}\uFF1A${r.supersedes}`) : null
		          ),
		          // 0.27 功能4：链行父子互跳 + 整卡回查（坏链停用由账本 cycle/brokenTo 标注决定）
		          onJump !== void 0 ? (0, import_react.createElement)(
		            "span",
		            { className: "bt-relay-jump", "data-bt-history-jump": "1" },
		            r.supersedes !== void 0 && r.supersedes !== "" ? (0, import_react.createElement)("button", {
		              className: "bt-btn bt-btn-xs",
		              type: "button",
		              "data-bt-parent-jump": r.supersedes,
		              onClick: () => onJump(r.supersedes),
		              title: t("relayFromTitle", { id: r.supersedes })
		            }, `${t("relayFrom")} ${r.supersedes.slice(0, 12)}`) : null,
		            (0, import_react.createElement)("button", {
		              className: "bt-btn bt-btn-xs",
		              type: "button",
		              "data-bt-card-jump": r.id,
		              onClick: () => onJump(r.id),
		              title: t("relayCardTitle", { id: r.id })
		            }, t("relayCardJump"))
		          ) : null,
		          // 弃置恢复（0.26 triage 接线）：归档卡的逆操作出口——搬回 pending/ 重新可见可取件
		          (0, import_react.createElement)(
		            "span",
		            { className: "bt-preview-actions" },
		            (0, import_react.createElement)("span", { className: "bt-preview-hint" }, t("historyHint")),
		            (0, import_react.createElement)("button", {
		              className: "bt-btn",
		              disabled: restoreBusyId !== null,
		              onClick: () => onRestore(r.id),
		              title: t("restoreBtnTitle")
		            }, restoreBusyId === r.id ? t("restoringBtn") : t("restoreBtn"))
		          )
		        ) : null
		      );
		    }) : null
		  );
		  return (0, import_react.createElement)("div", { className: "bt-history" }, head, body);
		}
		var ledNum = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0;
		var ledStr = (v) => typeof v === "string" ? v : "";
		function ledgerIsEmpty(l) {
		  const w = l.window;
		  const c = l.counts;
		  return ledNum(w?.lifecycleEvents) === 0 && ledNum(w?.relayRecords) === 0 && ledNum(c?.batons) === 0;
		}
		function RelayLedgerBlock({ t, lang, onJump }) {
		  const [open, setOpen] = (0, import_react.useState)(false);
		  const [data, setData] = (0, import_react.useState)(null);
		  const [busy, setBusy] = (0, import_react.useState)(false);
		  const [err, setErr] = (0, import_react.useState)(null);
		  const load = () => {
		    if (busy) return;
		    setBusy(true);
		    void getJson("/dsh-takeover/state?ledger=1").then((s) => {
		      setData(s.ledger ?? null);
		      setErr(null);
		      return void 0;
		    }).catch((e) => {
		      setErr(e instanceof Error ? e.message : String(e));
		    }).finally(() => setBusy(false));
		  };
		  const toggle = () => {
		    const next = !open;
		    setOpen(next);
		    if (next && data === null) load();
		  };
		  const l = data !== null && typeof data === "object" ? data : null;
		  const counts = l?.counts ?? null;
		  const window_ = l?.window ?? null;
		  const zombies = Array.isArray(l?.zombies) ? l.zombies : [];
		  const chains = Array.isArray(l?.chains) ? l.chains : [];
		  const unjoined = Array.isArray(l?.unjoined) ? l.unjoined : [];
		  const head = (0, import_react.createElement)(
		    "div",
		    {
		      className: `bt-history-head bt-pending${open ? " bt-pending-open" : ""}`,
		      role: "button",
		      tabIndex: 0,
		      "aria-expanded": open,
		      "aria-label": t("ledgerToggleAria"),
		      onClick: toggle,
		      onKeyDown: (e) => {
		        if (e.key === "Enter" || e.key === " ") {
		          e.preventDefault();
		          toggle();
		        }
		      }
		    },
		    (0, import_react.createElement)("span", { className: "bt-pend-icon", "aria-hidden": true }, "\u{1F4D2}"),
		    (0, import_react.createElement)("span", { className: "bt-pending-title" }, t("ledgerTitle")),
		    counts !== null ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-group", title: t("ledgerBadgeTitle") }, String(ledNum(counts.batons))) : null,
		    (0, import_react.createElement)("span", { className: "bt-pending-chev", "aria-hidden": true }, "\u25B8")
		  );
		  let body = null;
		  if (open) {
		    if (busy && data === null) {
		      body = (0, import_react.createElement)(
		        "div",
		        { className: "bt-history-body" },
		        (0, import_react.createElement)("div", { className: "bt-history-state" }, t("ledgerLoading"))
		      );
		    } else if (err !== null) {
		      body = (0, import_react.createElement)(
		        "div",
		        { className: "bt-history-body" },
		        (0, import_react.createElement)("div", { className: "bt-history-state bt-history-err" }, t("ledgerLoadFail", { error: err }))
		      );
		    } else if (l === null || counts === null || window_ === null) {
		      body = (0, import_react.createElement)(
		        "div",
		        { className: "bt-history-body" },
		        (0, import_react.createElement)("div", { className: "bt-history-state bt-history-err" }, t("ledgerLoadFail", { error: "state.ledger \u7F3A\u5E2D\uFF08\u8001 host \u6216\u805A\u5408\u964D\u7EA7\uFF09" }))
		      );
		    } else if (ledgerIsEmpty(l)) {
		      body = (0, import_react.createElement)(
		        "div",
		        { className: "bt-history-body" },
		        (0, import_react.createElement)("div", { className: "bt-banner bt-banner-info" }, t("ledgerEmpty"))
		      );
		    } else {
		      const lifeboatN = ledNum(counts.zombieLifeboat);
		      const countLine = (0, import_react.createElement)(
		        "div",
		        { className: "bt-history-state" },
		        `${t("ledgerCountsTitle")}\uFF1A`,
		        (0, import_react.createElement)("b", null, t("ledgerCountLine", {
		          x: ledNum(counts.continued),
		          y: ledNum(counts.abandoned),
		          z: ledNum(counts.zombie),
		          n: ledNum(counts.batons)
		        })),
		        lifeboatN > 0 ? t("ledgerCountsLifeboat", { m: lifeboatN }) : null
		      );
		      const chainRows = chains.map((c, i) => {
		        const steps = Array.isArray(c.steps) ? c.steps : [];
		        const ids = steps.map((s) => ledStr(s.id)).filter((s) => s !== "");
		        const cycleIds = Array.isArray(c.cycleIds) ? c.cycleIds.map(ledStr).filter((s) => s !== "") : [];
		        const forks = Array.isArray(c.forks) ? c.forks.map(ledStr).filter((s) => s !== "") : [];
		        const broken = steps.filter((s) => ledStr(s.brokenTo) !== "").map((s) => ledStr(s.brokenTo));
		        const receiptFor = steps.map((s) => ledStr(s.receiptFor)).find((s) => s !== "") ?? "";
		        return (0, import_react.createElement)(
		          "div",
		          { className: "bt-history-row bt-pending", key: `chain-${i}`, title: ids.join(" \u2190 ") },
		          (0, import_react.createElement)(
		            "span",
		            { className: "bt-pend-main" },
		            (0, import_react.createElement)(
		              "span",
		              { className: "bt-pend-line1" },
		              (0, import_react.createElement)("span", { className: "bt-pending-title" }, ids.join(" \u2190 ")),
		              c.cycle === true ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-new", title: t("ledgerCycleTitle", { ids: cycleIds.join("\u3001") }) }, t("ledgerCycleBadge")) : null,
		              forks.length > 0 ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-new", title: t("ledgerForkTitle", { n: forks.length, ids: forks.join("\u3001") }) }, t("ledgerForkBadge")) : null,
		              broken.map((b) => (0, import_react.createElement)("span", { className: "bt-tag bt-tag-new", key: `br-${b}`, title: t("ledgerBrokenTitle", { id: b }) }, t("ledgerBrokenBadge", { id: b.length > 16 ? `${b.slice(0, 16)}\u2026` : b })))
		            ),
		            (0, import_react.createElement)(
		              "span",
		              { className: "bt-pend-meta" },
		              receiptFor !== "" ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-group", title: t("ledgerReceiptTitle", { id: receiptFor }) }, t("ledgerReceiptBadge")) : null
		            )
		          ),
		          // 0.27 功能4：链行每棒一键跳到该卡（整卡一等对象）；成环/断链靠上面标注停用提示
		          onJump !== void 0 && ids.length > 0 ? (0, import_react.createElement)(
		            "span",
		            { className: "bt-relay-jump", "data-bt-ledger-jump": "1" },
		            ...ids.map((id) => (0, import_react.createElement)("button", {
		              key: `jump-${id}`,
		              className: "bt-btn bt-btn-xs",
		              type: "button",
		              "data-bt-ledger-card": id,
		              disabled: broken.includes(id) || c.cycle === true && cycleIds.includes(id),
		              title: broken.includes(id) ? t("relayBadLink", { id }) : c.cycle === true && cycleIds.includes(id) ? t("relayCycleStop") : t("relayCardTitle", { id }),
		              onClick: () => onJump(id)
		            }, id.slice(0, 12)))
		          ) : null
		        );
		      });
		      const zombieRows = zombies.map((z) => {
		        const id = ledStr(z.id);
		        const title = ledStr(z.title);
		        return (0, import_react.createElement)(
		          "div",
		          { className: "bt-history-row bt-pending", key: `z-${id}`, title: t("ledgerZombieTitle") },
		          (0, import_react.createElement)(
		            "span",
		            { className: "bt-pend-main" },
		            (0, import_react.createElement)(
		              "span",
		              { className: "bt-pend-line1" },
		              (0, import_react.createElement)("span", { className: "bt-pending-title" }, title !== "" ? title : id),
		              z.lifeboat === true ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-group", title: t("ledgerLifeboatTitle") }, t("ledgerLifeboatBadge")) : null,
		              (0, import_react.createElement)("span", { className: "bt-pend-id" }, id)
		            )
		          )
		        );
		      });
		      const unjoinedRows = unjoined.map((u, i) => {
		        const id = ledStr(u.id);
		        return (0, import_react.createElement)(
		          "div",
		          { className: "bt-history-row bt-pending", key: `u-${i}`, title: ledStr(u.detail) },
		          (0, import_react.createElement)(
		            "span",
		            { className: "bt-pend-main" },
		            (0, import_react.createElement)(
		              "span",
		              { className: "bt-pend-line1" },
		              (0, import_react.createElement)("span", { className: "bt-tag bt-tag-lowinfo" }, ledStr(u.kind)),
		              (0, import_react.createElement)("span", { className: "bt-pending-title" }, id),
		              (0, import_react.createElement)("span", { className: "bt-pend-time" }, ledStr(u.at) === "" ? t("noTime") : fmtTime(ledStr(u.at), lang))
		            )
		          )
		        );
		      });
		      body = (0, import_react.createElement)(
		        "div",
		        { className: "bt-history-body" },
		        countLine,
		        chains.length > 0 ? (0, import_react.createElement)("div", { className: "bt-history-state" }, t("ledgerChainsTitle", { n: chains.length })) : null,
		        ...chainRows,
		        ledNum(counts.chainless) > 0 ? (0, import_react.createElement)("div", { className: "bt-history-state" }, t("ledgerChainlessNote", { n: ledNum(counts.chainless) })) : null,
		        zombies.length > 0 ? (0, import_react.createElement)("div", { className: "bt-history-state" }, t("ledgerZombiesTitle", { n: zombies.length })) : null,
		        ...zombieRows,
		        unjoined.length > 0 ? (0, import_react.createElement)("div", { className: "bt-history-state" }, t("ledgerUnjoinedTitle", { n: unjoined.length })) : null,
		        ...unjoinedRows,
		        ledStr(window_.note) !== "" ? (0, import_react.createElement)("div", { className: "bt-history-state" }, ledStr(window_.note)) : null
		      );
		    }
		  }
		  return (0, import_react.createElement)("div", { className: "bt-history" }, head, body);
		}
		function TeamDeviceBlock({ t, lang }) {
		  const [open, setOpen] = (0, import_react.useState)(false);
		  const [team, setTeam] = (0, import_react.useState)(null);
		  const [devices, setDevices] = (0, import_react.useState)(null);
		  const [busy, setBusy] = (0, import_react.useState)(false);
		  const [teamErr, setTeamErr] = (0, import_react.useState)(null);
		  const [deviceErr, setDeviceErr] = (0, import_react.useState)(null);
		  const load = () => {
		    if (busy) return;
		    setBusy(true);
		    void getJson("/dsh-takeover/v3/team").then((b) => {
		      setTeam(b);
		      setTeamErr(null);
		      return void 0;
		    }).catch((e) => {
		      setTeamErr(e instanceof Error ? e.message : String(e));
		    });
		    void getJson("/dsh-takeover/v3/devices").then((b) => {
		      setDevices(b);
		      setDeviceErr(null);
		      return void 0;
		    }).catch((e) => {
		      setDeviceErr(e instanceof Error ? e.message : String(e));
		    }).finally(() => setBusy(false));
		  };
		  const toggle = () => {
		    const next = !open;
		    setOpen(next);
		    if (next) load();
		  };
		  const actionable = team?.attention?.actionableCount;
		  const head = (0, import_react.createElement)(
		    "div",
		    {
		      className: `bt-history-head bt-pending${open ? " bt-pending-open" : ""}`,
		      role: "button",
		      tabIndex: 0,
		      "aria-expanded": open,
		      "aria-label": t("teamDeviceToggleAria"),
		      onClick: toggle,
		      onKeyDown: (e) => {
		        if (e.key === "Enter" || e.key === " ") {
		          e.preventDefault();
		          toggle();
		        }
		      }
		    },
		    (0, import_react.createElement)("span", { className: "bt-pend-icon", "aria-hidden": true }, "\u{1F9E9}"),
		    (0, import_react.createElement)("span", { className: "bt-pending-title" }, t("teamDeviceTitle")),
		    typeof actionable === "number" && actionable > 0 ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-new", title: t("teamDeviceBadgeTitle") }, String(actionable)) : null,
		    (0, import_react.createElement)("span", { className: "bt-pending-chev", "aria-hidden": true }, "\u25B8")
		  );
		  let body = null;
		  if (open) {
		    const loading = busy && team === null && devices === null;
		    let teamSection;
		    if (teamErr !== null) {
		      teamSection = (0, import_react.createElement)("div", { className: "bt-history-state bt-history-err" }, t("teamFail", { error: teamErr }));
		    } else if (team === null) {
		      teamSection = (0, import_react.createElement)("div", { className: "bt-history-state" }, loading ? t("teamDeviceLoading") : "");
		    } else if (team.ok !== true) {
		      teamSection = (0, import_react.createElement)("div", { className: "bt-history-state bt-history-err" }, t("teamFail", { error: typeof team.error === "string" ? team.error : "\u672A\u77E5\u9519\u8BEF" }));
		    } else if (typeof team.note === "string" && team.note !== "") {
		      teamSection = (0, import_react.createElement)("div", { className: "bt-banner bt-banner-info" }, team.note, teamDevicesEmptyNote(t));
		    } else {
		      const teams = Array.isArray(team.merged?.teams) ? team.merged.teams : [];
		      const needed = team.attention?.needed === true;
		      const urgent = team.attention?.urgent;
		      const teamRows = teams.map((g, i) => {
		        const workers = Array.isArray(g.actionable) ? g.actionable : [];
		        const ready = typeof g.readyCount === "number" ? g.readyCount : 0;
		        return (0, import_react.createElement)(
		          "div",
		          { key: `tm-${i}`, className: "bt-history-row bt-pending", "data-team": ledStr(g.teamId) },
		          (0, import_react.createElement)(
		            "span",
		            { className: "bt-pend-main" },
		            (0, import_react.createElement)(
		              "span",
		              { className: "bt-pend-line1" },
		              (0, import_react.createElement)("span", { className: "bt-pending-title" }, ledStr(g.teamId)),
		              ready > 0 ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-group", title: t("teamReadyFoldTitle") }, t("teamReadyFold", { n: ready })) : null
		            ),
		            ...workers.map((w, j) => (0, import_react.createElement)(
		              "span",
		              { className: "bt-pend-line1", key: `w-${j}` },
		              (0, import_react.createElement)("span", { className: "bt-tag bt-tag-lowinfo" }, ledStr(w.status)),
		              (0, import_react.createElement)("span", { className: "bt-pending-title" }, `${ledStr(w.workerId)}\uFF08${ledStr(w.role)}\uFF09`),
		              (0, import_react.createElement)(
		                "span",
		                { className: "bt-pend-meta" },
		                ledStr(w.question) !== "" ? `${t("teamQuestion")}\uFF1A${ledStr(w.question)}` : ""
		              )
		            )),
		            workers.length === 0 ? (0, import_react.createElement)("span", { className: "bt-pend-line1" }, t("teamNoneActionable")) : null
		          )
		        );
		      });
		      teamSection = (0, import_react.createElement)(
		        "div",
		        { className: "bt-history-body" },
		        (0, import_react.createElement)("div", { className: "bt-history-state" }, t("teamSectionTitle")),
		        needed && urgent !== null && urgent !== void 0 ? (0, import_react.createElement)(
		          "div",
		          { className: "bt-banner bt-banner-err" },
		          `${t("teamUrgentLead")} ${ledStr(urgent.teamId)} / ${ledStr(urgent.workerId)}\uFF08${ledStr(urgent.role)}\uFF09\xB7 ${ledStr(urgent.status)}`
		        ) : null,
		        !needed ? (0, import_react.createElement)("div", { className: "bt-banner bt-banner-info" }, t("teamNoneNeeded", { n: typeof team.attention?.readyCount === "number" ? team.attention.readyCount : 0 })) : null,
		        ...teamRows
		      );
		    }
		    let deviceSection;
		    if (deviceErr !== null) {
		      deviceSection = (0, import_react.createElement)("div", { className: "bt-history-state bt-history-err" }, t("deviceFail", { error: deviceErr }));
		    } else if (devices === null) {
		      deviceSection = (0, import_react.createElement)("div", { className: "bt-history-state" }, "");
		    } else if (devices.ok !== true) {
		      deviceSection = (0, import_react.createElement)("div", { className: "bt-history-state bt-history-err" }, t("deviceFail", { error: typeof devices.error === "string" ? devices.error : "\u672A\u77E5\u9519\u8BEF" }));
		    } else {
		      const g = devices.groups ?? {};
		      const needsMe = Array.isArray(g.needsMe) ? g.needsMe : [];
		      const mine = Array.isArray(g.mine) ? g.mine : [];
		      const archivedN = Array.isArray(g.archived) ? g.archived.length : 0;
		      const staleN = Array.isArray(g.stale) ? g.stale.length : 0;
		      const row = (item, key) => {
		        const o = item !== null && typeof item === "object" ? item : {};
		        const updatedAt = ledNum(o["updatedAt"]);
		        return (0, import_react.createElement)(
		          "div",
		          { className: "bt-history-row bt-pending", key, "data-device-card": ledStr(o["id"]) },
		          (0, import_react.createElement)(
		            "span",
		            { className: "bt-pend-main" },
		            (0, import_react.createElement)(
		              "span",
		              { className: "bt-pend-line1" },
		              (0, import_react.createElement)("span", { className: "bt-pending-title" }, ledStr(o["title"]) !== "" ? ledStr(o["title"]) : ledStr(o["id"])),
		              (0, import_react.createElement)("span", { className: "bt-tag bt-tag-lowinfo" }, ledStr(o["state"]))
		            ),
		            (0, import_react.createElement)(
		              "span",
		              { className: "bt-pend-meta" },
		              `${ledStr(o["source"])} \xB7 ${updatedAt > 0 ? fmtTime(new Date(updatedAt).toISOString(), lang) : t("noTime")}`
		            )
		          )
		        );
		      };
		      const emptyAll = needsMe.length === 0 && mine.length === 0 && archivedN === 0 && staleN === 0 && ledNum(devices.otherDevices) === 0;
		      deviceSection = (0, import_react.createElement)(
		        "div",
		        { className: "bt-history-body" },
		        (0, import_react.createElement)(
		          "div",
		          { className: "bt-history-state" },
		          `${t("deviceSectionTitle")}\uFF08${t("deviceViewLabel")} ${ledStr(devices.device?.id) !== "" ? ledStr(devices.device.id) : "local"}\uFF09`
		        ),
		        emptyAll ? (0, import_react.createElement)("div", { className: "bt-banner bt-banner-info" }, t("deviceEmpty")) : null,
		        needsMe.length > 0 ? (0, import_react.createElement)("div", { className: "bt-history-state" }, t("deviceNeedsMe", { n: needsMe.length })) : null,
		        ...needsMe.map((item, i) => row(item, `nm-${i}`)),
		        mine.length > 0 ? (0, import_react.createElement)("div", { className: "bt-history-state" }, t("deviceMine", { n: mine.length })) : null,
		        ...mine.map((item, i) => row(item, `mn-${i}`)),
		        archivedN > 0 || staleN > 0 || ledNum(devices.otherDevices) > 0 ? (0, import_react.createElement)(
		          "div",
		          { className: "bt-history-state" },
		          [
		            archivedN > 0 ? t("deviceArchived", { n: archivedN }) : "",
		            staleN > 0 ? t("deviceStale", { n: staleN }) : "",
		            ledNum(devices.otherDevices) > 0 ? t("deviceOther", { n: ledNum(devices.otherDevices) }) : ""
		          ].filter((s) => s !== "").join(" \xB7 ")
		        ) : null
		      );
		    }
		    body = (0, import_react.createElement)("div", { className: "bt-history-body" }, teamSection, deviceSection);
		  }
		  return (0, import_react.createElement)("div", { className: "bt-history", "data-bt-team-device": "1" }, head, body);
		}
		function teamDevicesEmptyNote(t) {
		  return (0, import_react.createElement)("span", { className: "bt-pend-meta" }, ` ${t("teamDeviceEmptyNote")}`);
		}
		var DOCTOR_SEV_ORDER = { error: 0, warn: 1, info: 2 };
		function DoctorBlock({ doctor, t }) {
		  const [open, setOpen] = (0, import_react.useState)(false);
		  const issues = Array.isArray(doctor.issues) ? doctor.issues : [];
		  const nErr = issues.filter((i) => i.severity === "error").length;
		  const nWarn = issues.filter((i) => i.severity === "warn").length;
		  const nInfo = issues.length - nErr - nWarn;
		  const sevLabel = (s) => s === "error" ? t("doctorSevError") : s === "warn" ? t("doctorSevWarn") : t("doctorSevInfo");
		  const sevClass = (s) => s === "error" ? "bt-tag bt-tag-lowinfo" : s === "warn" ? "bt-tag bt-tag-group" : "bt-tag bt-tag-group";
		  const scanned = doctor.scanned;
		  const head = (0, import_react.createElement)(
		    "div",
		    {
		      className: `bt-history-head bt-pending${open ? " bt-pending-open" : ""}`,
		      role: "button",
		      tabIndex: 0,
		      "aria-expanded": open,
		      "aria-label": t("doctorIssueAria"),
		      onClick: () => setOpen(!open),
		      onKeyDown: (e) => {
		        if (e.key === "Enter" || e.key === " ") {
		          e.preventDefault();
		          setOpen(!open);
		        }
		      }
		    },
		    (0, import_react.createElement)("span", { className: "bt-pend-icon", "aria-hidden": true }, "\u{1FA7A}"),
		    (0, import_react.createElement)("span", { className: "bt-pending-title" }, t("doctorTitle")),
		    (0, import_react.createElement)("span", { className: "bt-tag bt-tag-group", title: t("doctorBadgeTitle") }, String(issues.length)),
		    (0, import_react.createElement)("span", { className: "bt-pending-chev", "aria-hidden": true }, "\u25B8")
		  );
		  const body = !open ? null : (0, import_react.createElement)(
		    "div",
		    { className: "bt-history-body" },
		    (0, import_react.createElement)("div", { className: "bt-sub" }, t("doctorScanned", {
		      p: scanned?.pendingCards ?? 0,
		      a: scanned?.archivedCards ?? 0,
		      ps: scanned?.pendingSidecars ?? 0,
		      as: scanned?.archivedSidecars ?? 0
		    })),
		    ...[...issues].sort((a, b) => (DOCTOR_SEV_ORDER[a.severity] ?? 9) - (DOCTOR_SEV_ORDER[b.severity] ?? 9)).map((i, idx) => (0, import_react.createElement)(
		      "div",
		      { key: `${i.kind}-${i.id}-${idx}`, className: "bt-history-row-wrap" },
		      (0, import_react.createElement)(
		        "div",
		        { className: "bt-history-row bt-pending" },
		        (0, import_react.createElement)("span", { className: sevClass(i.severity), title: t("doctorBadgeTitle") }, sevLabel(i.severity)),
		        (0, import_react.createElement)(
		          "span",
		          { className: "bt-pend-main" },
		          (0, import_react.createElement)(
		            "span",
		            { className: "bt-pend-line1" },
		            (0, import_react.createElement)("span", { className: "bt-pending-title", title: i.id }, `${i.kind} \xB7 ${i.id}`)
		          ),
		          (0, import_react.createElement)(
		            "span",
		            { className: "bt-pend-meta" },
		            (0, import_react.createElement)("span", { className: "bt-history-stop" }, i.detail)
		          )
		        )
		      )
		    )),
		    Array.isArray(doctor.notes) && doctor.notes.length > 0 ? (0, import_react.createElement)("div", { className: "bt-sub" }, `${t("doctorNotes")}\uFF1A${doctor.notes.join("\uFF1B")}`) : null
		  );
		  return (0, import_react.createElement)("div", { className: "bt-history" }, head, body);
		}
		function ProviderMatrix({ rows, busy, onToggle, t }) {
		  return (0, import_react.createElement)(
		    "div",
		    { className: "tk-mx" },
		    ...rows.map((r) => {
		      const label = PROVIDER_LABEL[r.name] ?? r.name;
		      const showNote = r.supported && r.note !== "";
		      const noteId = `bt-mnote-${r.name}`;
		      const pending = r.supported && (r.sessions === 0 && r.note !== "" || r.sessions < 0);
		      const idle = !r.supported || r.sessions === 0 && r.note === "";
		      const pillClass = r.supported && !pending ? "tk-pill tk-pill-ok" : "tk-pill tk-pill-warn";
		      const pillText = !r.supported ? t("pillNo") : pending ? t("pillPending") : t("pillOk");
		      return (0, import_react.createElement)(
		        "div",
		        {
		          key: r.name,
		          className: `tk-mxr${idle ? " tk-mxr-idle" : ""}`,
		          title: r.note !== "" ? r.note : void 0,
		          // aria-description 不是有效 ARIA 属性（读屏不识别）——改 aria-describedby 指向可见 note 节点
		          "aria-describedby": showNote ? noteId : void 0
		        },
		        (0, import_react.createElement)(
		          "span",
		          { className: "tk-mname-col" },
		          (0, import_react.createElement)(
		            "span",
		            { className: "tk-mname-wrap" },
		            (0, import_react.createElement)(ProviderIcon, { name: r.name }),
		            (0, import_react.createElement)("span", { className: "tk-mname" }, label),
		            (0, import_react.createElement)("span", { className: "tk-mid" }, r.name)
		          ),
		          showNote ? (0, import_react.createElement)("span", { className: "tk-mnote", id: noteId }, r.note) : null
		        ),
		        (0, import_react.createElement)(
		          "span",
		          { className: "tk-mstat" },
		          r.supported ? r.sessions >= 0 ? t("sessionsCount", { n: r.sessions }) : t("sessionsProbeFail") : r.note !== "" ? t("unsupportedNote", { note: r.note }) : t("unsupported"),
		          // 云端导出落盘标：exports/ 下有导出文件才出（读取器已并网的可见性；
		          // exports 字段防御式消费——老 host 半缺席时按 0 处理，标不出）
		          (r.exports ?? 0) > 0 ? (0, import_react.createElement)("span", {
		            className: "tk-mexp",
		            title: t("exportsBadgeTitle", { name: r.name, n: r.exports ?? 0 })
		          }, t("exportsBadge", { n: r.exports ?? 0 })) : null
		        ),
		        (0, import_react.createElement)("span", { className: pillClass }, pillText),
		        (0, import_react.createElement)("button", {
		          className: `tk-switch${r.enabled ? " tk-switch-on" : ""}`,
		          type: "button",
		          role: "switch",
		          "aria-checked": r.enabled,
		          "aria-label": t("toggleAria", { label, id: r.name }),
		          disabled: busy !== null,
		          title: r.enabled ? t("toggleDisable", { label }) : t("toggleEnable", { label }),
		          onClick: () => {
		            onToggle(r.name, !r.enabled);
		          }
		        })
		      );
		    })
		  );
		}
		function TargetChips({ sel, lang, onSelect, ariaLabel }) {
		  return (0, import_react.createElement)(
		    "div",
		    { className: "bt-chips", role: "group", "aria-label": ariaLabel, style: { marginTop: 8 } },
		    ...OUTBOUND_TARGETS.map((tg) => (0, import_react.createElement)(
		      "button",
		      {
		        key: tg,
		        className: `bt-chip${sel === tg ? " bt-chip-on" : ""}`,
		        "aria-pressed": sel === tg,
		        type: "button",
		        onClick: () => onSelect(tg)
		      },
		      // 与左侧来源 pills 同款品牌图标——「交接给谁」不再是裸文字钮（any 用本插件品牌小标）
		      tg === "any" ? (0, import_react.createElement)("span", { className: "bt-icon", style: { width: 13, height: 13, background: "linear-gradient(135deg, #6366F1, #8B5CF6)" }, dangerouslySetInnerHTML: { __html: '<svg viewBox="0 0 64 64" width="100%" height="100%"><g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 19 L27 32 L15 45"/><path d="M29 19 L41 32 L29 45"/></g></svg>' } }) : (0, import_react.createElement)(ProviderIcon, { name: tg, size: 13 }),
		      (0, import_react.createElement)("span", { className: "bt-chip-label" }, OUTBOUND_LABELS[tg][lang])
		    ))
		  );
		}
		function PickupGuide({ target, lang, t }) {
		  const sample = pickupCommand(target, "<\u5361\u7247\u7F16\u53F7>", lang);
		  const lines = [
		    (0, import_react.createElement)("div", { className: "bt-sub", key: "g0" }, t("pickupGuideIntro", { label: OUTBOUND_LABELS[target][lang] })),
		    (0, import_react.createElement)(
		      "div",
		      { className: "bt-fsprev-line", key: "g1" },
		      (0, import_react.createElement)("span", { className: "bt-fsprev-text", style: { fontFamily: "monospace", fontSize: 11 } }, sample)
		    ),
		    (0, import_react.createElement)("div", { className: "bt-sub", key: "g2" }, t("pickupGuideDsh"))
		  ];
		  return (0, import_react.createElement)("div", { className: "bt-fsprev", style: { marginTop: 8 } }, ...lines);
		}
		function SendCard({ sessionId, t, lang, onNotice, bare }) {
		  const [target, setTarget] = (0, import_react.useState)("any");
		  const [busy, setBusy] = (0, import_react.useState)(false);
		  const [sent, setSent] = (0, import_react.useState)(false);
		  const [copied, setCopied] = (0, import_react.useState)(false);
		  const copyTimer = (0, import_react.useRef)(void 0);
		  const copyInstruction = (text, notice, tone = "warn") => {
		    void copyText(text).then(() => {
		      setCopied(true);
		      window.clearTimeout(copyTimer.current);
		      copyTimer.current = window.setTimeout(() => setCopied(false), 2400);
		      onNotice(notice, tone);
		    }).catch((e) => onNotice(errorMessage(e), "err"));
		  };
		  const targetLabelText = OUTBOUND_LABELS[target][lang];
		  const send = () => {
		    if (busy) return;
		    const instruction = outboundCommand(lang, target === "any" ? void 0 : targetLabelText);
		    if (sessionId === void 0 || sessionId === "") {
		      copyInstruction(instruction, t("sendCopiedNotice"), "warn");
		      return;
		    }
		    setBusy(true);
		    void post("/dsh-takeover/send", { sessionId, lang, target }).then((r) => {
		      if (r.ok) {
		        setSent(true);
		        onNotice(t("sentNotice"), "ok");
		        return void 0;
		      }
		      if (typeof r.instruction === "string" && r.instruction !== "") {
		        copyInstruction(r.instruction, `${t("sendFallbackNotice")}\uFF1A${r.error}`, "warn");
		        return void 0;
		      }
		      throw codedError(r.code, r.error);
		    }).catch((e) => onNotice(failBannerText(failCodeOf(e), errorMessage(e), lang), "err")).finally(() => setBusy(false));
		  };
		  return (0, import_react.createElement)(
		    "div",
		    { className: bare === true ? "bt-bare" : "bt-card" },
		    bare === true ? null : (0, import_react.createElement)(
		      "div",
		      { className: "bt-head" },
		      (0, import_react.createElement)("span", { className: "bt-title-sec" }, t("sendTitle"))
		    ),
		    bare === true ? null : (0, import_react.createElement)("div", { className: "bt-sub" }, sessionId !== void 0 && sessionId !== "" ? t("sendHint") : t("sendHintCopy")),
		    (0, import_react.createElement)("div", { className: "bt-sub", style: { marginTop: 6, fontWeight: 600 } }, t("targetGroupLabel")),
		    (0, import_react.createElement)(TargetChips, { sel: target, lang, onSelect: setTarget, ariaLabel: t("targetGroupLabel") }),
		    (0, import_react.createElement)(
		      "div",
		      { style: { display: "flex", gap: 8, alignItems: "center", marginTop: 8 } },
		      (0, import_react.createElement)(
		        "button",
		        {
		          className: "bt-btn bt-btn-primary",
		          type: "button",
		          disabled: busy,
		          onClick: send,
		          title: t("sendBtnTitle")
		        },
		        copied ? t("copiedBtn") : busy ? t("sendBusy") : target === "any" ? t("sendBtn") : t("sendBtnTo", { label: targetLabelText })
		      )
		    ),
		    (0, import_react.createElement)(
		      "details",
		      { className: "bt-note", open: sent, style: { marginTop: 8 } },
		      (0, import_react.createElement)("summary", null, t("pickupGuideTitle")),
		      (0, import_react.createElement)(
		        "div",
		        { className: "bt-note-body" },
		        (0, import_react.createElement)(PickupGuide, { target, lang, t })
		      )
		    )
		  );
		}
		function MemoryCard({ t, lang, onError, onNotice, onPushed, defaultOpen, active, bare }) {
		  const [open, setOpen] = (0, import_react.useState)(defaultOpen === true || bare === true);
		  const [scanned, setScanned] = (0, import_react.useState)(false);
		  const [rows, setRows] = (0, import_react.useState)(null);
		  const [picked, setPicked] = (0, import_react.useState)(/* @__PURE__ */ new Set());
		  const [target, setTarget] = (0, import_react.useState)("any");
		  const [busy, setBusy] = (0, import_react.useState)(false);
		  const scan = () => {
		    setScanned(true);
		    setRows(null);
		    void getJson("/dsh-takeover/memory-scan").then((b) => {
		      setRows(b.sources);
		      setPicked(new Set(b.sources.filter((r) => r.exists).map((r) => r.key)));
		    }).catch((e) => onError(e instanceof Error ? e.message : String(e)));
		  };
		  (0, import_react.useEffect)(() => {
		    if ((open || bare === true && active === true) && !scanned) scan();
		  }, [open, scanned]);
		  const toggle = (key) => {
		    setPicked((prev) => {
		      const next = new Set(prev);
		      if (next.has(key)) next.delete(key);
		      else next.add(key);
		      return next;
		    });
		  };
		  const push = () => {
		    if (busy || picked.size === 0) return;
		    setBusy(true);
		    void post("/dsh-takeover/memory-push", { keys: [...picked], target }).then((r) => {
		      if (!r.ok) throw new Error(r.error);
		      onNotice(t("memoryPushedNotice", { n: r.sources }));
		      onPushed();
		    }).catch((e) => onError(e instanceof Error ? e.message : String(e))).finally(() => setBusy(false));
		  };
		  const kb = (n) => n >= 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${n} B`;
		  const existing = rows?.filter((r) => r.exists) ?? [];
		  const missing = rows?.filter((r) => !r.exists).length ?? 0;
		  if (bare === true) {
		    return (0, import_react.createElement)(
		      "div",
		      { className: "bt-bare" },
		      (0, import_react.createElement)(
		        "div",
		        { className: "bt-sub", style: { margin: "2px 0 8px" } },
		        rows === null ? (0, import_react.createElement)("span", { className: "bt-sub bt-fs-empty" }, scanned ? t("memoryScanning") : "") : null
		      ),
		      rows === null ? null : existing.length === 0 ? (0, import_react.createElement)("div", { className: "bt-sub bt-fs-empty" }, t("memoryNone")) : [
		        (0, import_react.createElement)(
		          "div",
		          { key: "rows", style: { display: "grid", gap: 4, marginTop: 4 } },
		          ...existing.map((r) => (0, import_react.createElement)(
		            "label",
		            {
		              key: r.key,
		              style: {
		                display: "flex",
		                gap: 8,
		                alignItems: "center",
		                fontSize: 12,
		                cursor: "pointer"
		              },
		              title: r.preview !== "" ? r.preview : r.path
		            },
		            (0, import_react.createElement)("input", {
		              type: "checkbox",
		              checked: picked.has(r.key),
		              onChange: () => {
		                toggle(r.key);
		              }
		            }),
		            (0, import_react.createElement)("span", { style: { flex: "0 0 auto", fontWeight: 600 } }, r.agent),
		            (0, import_react.createElement)("span", { style: { flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", opacity: 0.75 } }, r.path),
		            (0, import_react.createElement)("span", { style: { flex: "0 0 auto", opacity: 0.6 } }, kb(r.bytes))
		          ))
		        ),
		        missing > 0 ? (0, import_react.createElement)("div", { key: "missing", className: "bt-sub", style: { marginTop: 4, opacity: 0.6 } }, t("memoryMissingNote", { n: missing })) : null,
		        (0, import_react.createElement)(TargetChips, { key: "targets", sel: target, lang, onSelect: setTarget, ariaLabel: t("targetGroupLabel") }),
		        (0, import_react.createElement)(
		          "div",
		          { key: "act", style: { display: "flex", gap: 8, alignItems: "center", marginTop: 8 } },
		          (0, import_react.createElement)("button", {
		            className: "bt-btn bt-btn-primary",
		            type: "button",
		            disabled: busy || picked.size === 0,
		            onClick: push,
		            title: t("memoryPushBtnTitle")
		          }, busy ? t("memoryPushing") : t("memoryPushBtn", { n: picked.size }))
		        )
		      ]
		    );
		  }
		  return (0, import_react.createElement)(
		    "details",
		    {
		      className: "bt-group",
		      open,
		      onToggle: (e) => {
		        const now = e.target?.open === true;
		        setOpen(now);
		        if (now && !scanned) scan();
		      }
		    },
		    (0, import_react.createElement)(
		      "summary",
		      { className: "bt-pending", style: { listStyle: "none", cursor: "pointer" } },
		      (0, import_react.createElement)("span", {
		        className: "bt-logo",
		        style: { width: 13, height: 13, display: "inline-block", opacity: 0.9 },
		        dangerouslySetInnerHTML: { __html: MEMORY_SVG }
		      }),
		      (0, import_react.createElement)("span", { className: "bt-title-sec" }, `${t("memoryTitle")}`),
		      (0, import_react.createElement)("span", { className: "bt-spacer" }),
		      (0, import_react.createElement)("span", { className: "bt-pending-chev", "aria-hidden": true }, "\u25B8")
		    ),
		    (0, import_react.createElement)(
		      "div",
		      { style: { padding: "8px 2px 2px" } },
		      (0, import_react.createElement)("div", { className: "bt-sub" }, t("memoryHint")),
		      rows === null ? (0, import_react.createElement)("div", { className: "bt-sub bt-fs-empty" }, scanned ? t("memoryScanning") : t("memoryExpandHint")) : existing.length === 0 ? (0, import_react.createElement)("div", { className: "bt-sub bt-fs-empty" }, t("memoryNone")) : [
		        (0, import_react.createElement)(
		          "div",
		          { key: "rows", style: { display: "grid", gap: 4, marginTop: 8 } },
		          ...existing.map((r) => (0, import_react.createElement)(
		            "label",
		            {
		              key: r.key,
		              style: {
		                display: "flex",
		                gap: 8,
		                alignItems: "center",
		                fontSize: 12,
		                cursor: "pointer"
		              },
		              title: r.preview !== "" ? r.preview : r.path
		            },
		            (0, import_react.createElement)("input", {
		              type: "checkbox",
		              checked: picked.has(r.key),
		              onChange: () => {
		                toggle(r.key);
		              }
		            }),
		            (0, import_react.createElement)("span", { style: { flex: "0 0 auto", fontWeight: 600 } }, r.agent),
		            (0, import_react.createElement)("span", { style: { flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", opacity: 0.75 } }, r.path),
		            (0, import_react.createElement)("span", { style: { flex: "0 0 auto", opacity: 0.6 } }, kb(r.bytes))
		          ))
		        ),
		        missing > 0 ? (0, import_react.createElement)("div", { key: "missing", className: "bt-sub", style: { marginTop: 4, opacity: 0.6 } }, t("memoryMissingNote", { n: missing })) : null,
		        (0, import_react.createElement)(TargetChips, { key: "targets", sel: target, lang, onSelect: setTarget, ariaLabel: t("targetGroupLabel") }),
		        (0, import_react.createElement)(
		          "div",
		          { key: "act", style: { display: "flex", gap: 8, alignItems: "center", marginTop: 8 } },
		          (0, import_react.createElement)("button", {
		            className: "bt-btn bt-btn-primary",
		            type: "button",
		            disabled: busy || picked.size === 0,
		            onClick: push,
		            title: t("memoryPushBtnTitle")
		          }, busy ? t("memoryPushing") : t("memoryPushBtn", { n: picked.size }))
		        )
		      ]
		    )
		  );
		}
		function HelpCard({ t }) {
		  const entries = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => ({
		    q: t(`qa${i}q`),
		    a: t(`qa${i}a`)
		  }));
		  return (0, import_react.createElement)(
		    "div",
		    { className: "bt-card", "data-help-card": "1" },
		    (0, import_react.createElement)(
		      "div",
		      { className: "bt-head" },
		      (0, import_react.createElement)("span", {
		        className: "bt-logo",
		        style: { width: 13, height: 13, display: "inline-block", opacity: 0.9 },
		        dangerouslySetInnerHTML: { __html: HELP_SVG }
		      }),
		      (0, import_react.createElement)("span", { className: "bt-title-sec" }, t("helpTitle"))
		    ),
		    // 三步上手（复用引导条文案——引导条消失后的唯一常驻指南）
		    (0, import_react.createElement)(
		      "div",
		      { style: { display: "grid", gap: 4, fontSize: 12, marginBottom: 10 } },
		      (0, import_react.createElement)("span", { style: { fontWeight: 600 } }, t("popoverSubtitle")),
		      (0, import_react.createElement)("span", { style: { opacity: 0.85 } }, `\u2460 ${t("onboard1")}`),
		      (0, import_react.createElement)("span", { style: { opacity: 0.85 } }, `\u2461 ${t("onboard2")}`),
		      (0, import_react.createElement)("span", { style: { opacity: 0.85 } }, `\u2462 ${t("onboard3")}`)
		    ),
		    (0, import_react.createElement)(
		      "div",
		      { style: { display: "grid", gap: 8 } },
		      ...entries.map((e, i) => (0, import_react.createElement)(
		        "div",
		        { key: i, style: { marginBottom: 8 } },
		        (0, import_react.createElement)("div", { style: { fontWeight: 600, marginBottom: 2 } }, e.q),
		        (0, import_react.createElement)("div", { style: { opacity: 0.85 } }, e.a)
		      ))
		    ),
		    // 键盘速查表（0.27 功能10）：G 和弦/J/K/Enter 与既有键位的唯一常驻清单（? 速查）；
		    // 键位与 handler 的对应在 keyboard-grammar.spec 逐条钉住
		    (0, import_react.createElement)(
		      "div",
		      { "data-kbd-sheet": "1", style: { marginTop: 10, paddingTop: 8, borderTop: "1px dashed var(--bt-line)" } },
		      (0, import_react.createElement)("div", { style: { fontWeight: 600, marginBottom: 4 } }, t("kbdTitle")),
		      ...[
		        ["G I \xB7 G B \xB7 G H \xB7 G M \xB7 G ?", t("kbdRowViews")],
		        ["J / K", t("kbdRowCursor")],
		        ["Enter", t("kbdRowTake")],
		        ["/", t("kbdRowFilter")],
		        ["Ctrl / \u2318 + K", t("kbdRowPalette")],
		        ["\u2191 / \u2193", t("kbdRowRail")],
		        ["Esc", t("kbdRowEsc")]
		      ].map(([k, d], i) => (0, import_react.createElement)(
		        "div",
		        { key: i, style: { display: "flex", gap: 8, marginBottom: 2 } },
		        (0, import_react.createElement)("span", { style: { flex: "none", minWidth: 168, fontFamily: "ui-monospace, monospace", fontSize: 11, opacity: 0.9 } }, k),
		        (0, import_react.createElement)("span", { style: { opacity: 0.85 } }, d)
		      ))
		    )
		  );
		}
		function ForeignBrowser({ state, t, lang, onError, onNotice, navigate, bare, active, registerTakeoverCommand }) {
		  const providers = state?.providers ?? [];
		  const [sel, setSel] = (0, import_react.useState)(null);
		  const [lists, setLists] = (0, import_react.useState)({});
		  const [loading, setLoading] = (0, import_react.useState)({});
		  const [query, setQuery] = (0, import_react.useState)("");
		  const [cwdSel, setCwdSel] = (0, import_react.useState)(null);
		  const [subOpen, setSubOpen] = (0, import_react.useState)(false);
		  const [busyKey, setBusyKey] = (0, import_react.useState)(null);
		  const [deliveredKey, setDeliveredKey] = (0, import_react.useState)(null);
		  const [runOnly, setRunOnly] = (0, import_react.useState)(false);
		  const [pendingGate, setPendingGate] = (0, import_react.useState)(null);
		  const [gateBusy, setGateBusy] = (0, import_react.useState)(false);
		  const [openId, setOpenId] = (0, import_react.useState)(null);
		  const [previews, setPreviews] = (0, import_react.useState)({});
		  const [copied, setCopied] = (0, import_react.useState)(null);
		  const copyTimer = (0, import_react.useRef)(void 0);
		  const load = (provider2) => {
		    setLoading((prev) => ({ ...prev, [provider2]: true }));
		    void getJson(`/dsh-takeover/sessions?provider=${encodeURIComponent(provider2)}`).then((b) => {
		      if (b.ok !== true) throw new Error(b.error);
		      setLists((prev) => ({ ...prev, [provider2]: b }));
		    }).catch((e) => onError(e instanceof Error ? e.message : String(e))).finally(() => setLoading((cur) => {
		      if (cur[provider2] !== true) return cur;
		      const next = { ...cur };
		      delete next[provider2];
		      return next;
		    }));
		  };
		  (0, import_react.useEffect)(() => {
		    if (bare !== true || active !== true || sel !== null) return;
		    const best = [...providers].filter((p) => p.supported && p.enabled && p.sessions > 0).sort((a, b) => b.sessions - a.sessions)[0];
		    if (best !== void 0) {
		      setSel(best.name);
		      load(best.name);
		    }
		  }, [bare, active, providers, sel]);
		  const loadPreview = (provider2, id) => {
		    setPreviews((prev) => ({ ...prev, [id]: { loading: true, data: prev[id]?.data ?? null, error: null } }));
		    void getJson(
		      `/dsh-takeover/session-preview?provider=${encodeURIComponent(provider2)}&reference=${encodeURIComponent(id)}`
		    ).then((b) => {
		      if (b.ok !== true) throw new Error(b.error);
		      setPreviews((prev) => ({ ...prev, [id]: { loading: false, data: b, error: null } }));
		    }).catch((e) => {
		      setPreviews((prev) => ({ ...prev, [id]: { loading: false, data: null, error: e instanceof Error ? e.message : String(e) } }));
		    });
		  };
		  const copy = (key, text) => {
		    void copyText(text).then(() => {
		      setCopied(key);
		      window.clearTimeout(copyTimer.current);
		      copyTimer.current = window.setTimeout(() => setCopied(null), 1600);
		    }).catch((e) => onError(e instanceof Error ? e.message : String(e)));
		  };
		  const now = Date.now();
		  const list = sel !== null ? lists[sel] : void 0;
		  const provider = sel ?? "";
		  const clip = (s, n = 260) => s.length > n ? `${s.slice(0, n)}\u2026` : s;
		  const gateWounds = (card) => {
		    const ws = Array.isArray(card.wounds) ? card.wounds : [];
		    return ws.map((w) => {
		      const o = w !== null && typeof w === "object" ? w : {};
		      return {
		        kind: typeof o["kind"] === "string" ? o["kind"] : "",
		        item: typeof o["item"] === "string" ? o["item"] : "",
		        detail: typeof o["detail"] === "string" ? o["detail"] : ""
		      };
		    }).filter((w) => w.item !== "" || w.detail !== "");
		  };
		  const gateBasis = (card) => typeof card.basis === "string" ? card.basis : "";
		  const preflightOf = async (providerName, id) => {
		    try {
		      const b = await getJson(
		        `/dsh-takeover/preflight?provider=${encodeURIComponent(providerName)}&reference=${encodeURIComponent(id)}`
		      );
		      if (b.ok !== true) return null;
		      const card = b.card !== null && typeof b.card === "object" ? b.card : null;
		      if (card === null) return null;
		      return card.verdict === "ready" || card.verdict === "wounded" || card.verdict === "decline" ? card : null;
		    } catch {
		      return null;
		    }
		  };
		  const runTakeover = async (key, mode, id, confirmed = false) => {
		    if (busyKey !== null) return;
		    const fallback = mode === "take_deposit" ? depositCommand(provider, id, lang) : takeoverCommand(provider, id);
		    setBusyKey(key);
		    if (confirmed !== true) {
		      setGateBusy(true);
		      const card = await preflightOf(provider, id);
		      setGateBusy(false);
		      if (card !== null) {
		        if (card.verdict === "decline") {
		          setBusyKey(null);
		          onNotice(t("preflightDeclineBanner", { basis: gateBasis(card) }), "err");
		          return;
		        }
		        if (card.verdict === "wounded") {
		          setBusyKey(null);
		          setPendingGate({ key, mode, id, card });
		          return;
		        }
		        const checks = Array.isArray(card.checks) ? card.checks : [];
		        if (checks.some((c) => c !== null && typeof c === "object" && c["state"] === "unknown")) {
		          onNotice(t("preflightReadyNote", { basis: gateBasis(card) }), "warn");
		        }
		      } else {
		        onNotice(t("preflightFailNote", { error: "\u9884\u68C0\u7AEF\u70B9\u4E0D\u53EF\u8FBE" }), "warn");
		      }
		    } else {
		      setPendingGate(null);
		    }
		    void post(
		      "/dsh-takeover/takeover",
		      { mode, provider, reference: id, lang }
		    ).then((r) => {
		      if (!r.ok) throw codedError(r.code, r.error);
		      setDeliveredKey(key);
		      const switched = navigate(r.sessionId);
		      onNotice(t(switched ? "deliveredNoticeNav" : "deliveredNotice", { title: r.title }), "ok");
		      return void 0;
		    }).catch((e) => {
		      const reason = failBannerText(failCodeOf(e), errorMessage(e), lang);
		      copyText(fallback).then(() => {
		        setCopied(key);
		        window.clearTimeout(copyTimer.current);
		        copyTimer.current = window.setTimeout(() => setCopied(null), 2400);
		        onNotice(t("fallbackNotice", { reason }), "warn");
		      }).catch((ce) => onNotice(`${failBannerText(failCodeOf(e), reason, lang)}\uFF1B${t("fallbackCopyFail")}\uFF1A${errorMessage(ce)}`, "err"));
		    }).finally(() => setBusyKey(null));
		  };
		  const line = (label, text, key) => (0, import_react.createElement)(
		    "div",
		    { className: "bt-fsprev-line", key },
		    label !== "" ? (0, import_react.createElement)("span", { className: "bt-fsprev-label" }, label) : null,
		    (0, import_react.createElement)("span", { className: "bt-fsprev-text" }, text)
		  );
		  const previewNode = (id) => {
		    const pv = previews[id];
		    if (pv === void 0 || pv.loading) return (0, import_react.createElement)("div", { className: "bt-fsprev" }, t("loading"));
		    if (pv.error !== null) {
		      return (0, import_react.createElement)("div", { className: "bt-fsprev bt-fsprev-warn" }, `${t("previewLoadFail")}\uFF1A${pv.error}`);
		    }
		    const d = pv.data;
		    if (d === null) return null;
		    const warns = d.skeleton.warnings.split("\n").map((s) => s.trim()).filter((s) => s !== "").slice(0, 3);
		    return (0, import_react.createElement)(
		      "div",
		      { className: "bt-fsprev" },
		      (0, import_react.createElement)(
		        "div",
		        { className: "bt-fsprev-line" },
		        (0, import_react.createElement)(
		          "span",
		          { className: "bt-fsprev-label" },
		          t("previewTurns", { n: d.summary.turnCount, u: d.summary.userTurns })
		        ),
		        d.note !== void 0 ? (0, import_react.createElement)("span", { className: "bt-fsprev-warn" }, d.note) : null
		      ),
		      d.summary.firstUserMessage !== "" ? line(t("previewFirst"), clip(d.summary.firstUserMessage), "pv-first") : null,
		      ...d.summary.tailProgress.slice(0, 2).map((s, i) => line(i === 0 ? t("previewTail") : "", clip(s, 200), `pv-tail-${i}`)),
		      line(t("previewStop"), clip(d.skeleton.stopped), "pv-stop"),
		      ...warns.map((w, i) => (0, import_react.createElement)("div", { className: "bt-fsprev-line bt-fsprev-warn", key: `pv-warn-${i}` }, `\u26A0 ${clip(w, 200)}`))
		    );
		  };
		  const toggleRow = (r, open) => {
		    setOpenId(open ? null : r.id);
		    if (!open && previews[r.id] === void 0 && sel !== null) loadPreview(sel, r.id);
		  };
		  const fsessDisplayTitle = (raw, idShown) => {
		    const trimmed = raw.trim();
		    if (trimmed === "") return idShown;
		    const cleaned = trimmed.replace(/<local-command-[a-z-]+>[\s\S]*?<\/local-command-[a-z-]+>/gi, "").replace(/<local-command-[a-z-]+>/gi, "").replace(/^Reply only with[^\n]*\n?/i, "").trim();
		    return cleaned !== "" ? (cleaned.split("\n")[0] ?? idShown).slice(0, 200) : idShown;
		  };
		  const rowNode = (r) => {
		    const open = openId === r.id;
		    const idShown = shortId(r);
		    const idKey = `id:${r.id}`;
		    const rowCol = projectColor(r.cwd);
		    return (0, import_react.createElement)(
		      "div",
		      {
		        key: r.id,
		        className: "bt-fsess",
		        // 项目色左缘条：整个列表按项目着色——滚动里扫一眼就知道哪片是哪个项目
		        style: { borderLeft: `3px solid ${rowCol.hex}` }
		      },
		      (0, import_react.createElement)(
		        "div",
		        { className: "bt-fsess-line1" },
		        (0, import_react.createElement)("span", {
		          className: "bt-fsess-title",
		          role: "button",
		          tabIndex: 0,
		          "aria-expanded": open,
		          title: fsessDisplayTitle(r.title, r.id),
		          onClick: () => toggleRow(r, open),
		          onKeyDown: (e) => {
		            if (e.key === "Enter" || e.key === " ") {
		              e.preventDefault();
		              toggleRow(r, open);
		            }
		          }
		        }, fsessDisplayTitle(r.title, idShown)),
		        // 运行证据徽标（0.26 第三波接线）：正向证据才出标——口径（接管会话存活）进悬浮，
		        // 原生侧不可知不断言
		        runningSet.has(r.id) ? (0, import_react.createElement)("span", { className: "bt-tag bt-tag-group", title: t("runBadgeTitle") }, t("runChip")) : null,
		        (0, import_react.createElement)("span", { className: "bt-fsess-time" }, relTime(r.updatedAt, now, lang))
		      ),
		      (0, import_react.createElement)(
		        "div",
		        { className: "bt-fsess-line2" },
		        (() => {
		          const col = projectColor(r.cwd);
		          const label = r.cwd === "" ? "\u2014" : r.cwd.split(/[\\/]/).filter(Boolean).pop() ?? r.cwd;
		          return (0, import_react.createElement)("span", {
		            className: "bt-fsess-src",
		            title: r.cwd !== "" ? r.cwd : void 0,
		            style: r.cwd === "" ? void 0 : { color: col.hex }
		          }, (0, import_react.createElement)(FolderIcon, { color: col.hex }), label);
		        })(),
		        (0, import_react.createElement)("span", {
		          className: "bt-fsess-id",
		          role: "button",
		          tabIndex: 0,
		          title: t("copyIdTitle"),
		          onClick: () => copy(idKey, r.id),
		          onKeyDown: (e) => {
		            if (e.key === "Enter" || e.key === " ") {
		              e.preventDefault();
		              copy(idKey, r.id);
		            }
		          }
		        }, copied === idKey ? t("copiedBtn") : idShown),
		        (0, import_react.createElement)(
		          "span",
		          { className: "bt-fsess-act" },
		          (0, import_react.createElement)(
		            "button",
		            {
		              className: "bt-btn bt-btn-xs bt-btn-primary",
		              type: "button",
		              disabled: busyKey !== null,
		              title: t("takeoverTitle"),
		              onClick: () => {
		                void runTakeover(`take:${r.id}`, "take", r.id);
		              }
		            },
		            deliveredKey === `take:${r.id}` ? t("deliveredBtn") : busyKey === `take:${r.id}` ? gateBusy ? t("preflightBusy") : t("deliveringBtn") : copied === `take:${r.id}` ? t("fallbackCopyBtn") : t("takeoverBtn")
		          ),
		          (0, import_react.createElement)(
		            "button",
		            {
		              className: "bt-btn bt-btn-xs",
		              type: "button",
		              disabled: busyKey !== null,
		              title: t("depositTitle"),
		              onClick: () => {
		                void runTakeover(`dep:${r.id}`, "take_deposit", r.id);
		              }
		            },
		            deliveredKey === `dep:${r.id}` ? t("deliveredBtn") : busyKey === `dep:${r.id}` ? gateBusy ? t("preflightBusy") : t("deliveringBtn") : copied === `dep:${r.id}` ? t("fallbackCopyBtn") : t("depositBtn")
		          )
		        )
		      ),
		      open ? previewNode(r.id) : null
		    );
		  };
		  const matched = list !== void 0 ? filterSessions(list.sessions, query) : [];
		  const runningRaw = list !== void 0 ? list.runningIds : void 0;
		  const runningIds = Array.isArray(runningRaw) ? runningRaw.filter((x) => typeof x === "string") : null;
		  const runningSet = new Set(runningIds ?? []);
		  const facets = list !== void 0 ? cwdFacets(matched) : [];
		  const cwdEffective = facets.some((f) => f.cwd === cwdSel) ? cwdSel : null;
		  const runKeep = (r) => runOnly !== true || runningSet.has(r.id);
		  const visible = filterByCwd(matched, cwdEffective).filter((r) => !isSubagentSession(r)).filter(runKeep);
		  const subRows = filterByCwd(matched, cwdEffective).filter(isSubagentSession).filter(runKeep);
		  const firstRow = visible[0];
		  const firstRowId = firstRow !== void 0 ? firstRow.id : "";
		  (0, import_react.useEffect)(() => {
		    const reg = registerTakeoverCommand;
		    if (reg === void 0) return;
		    reg(firstRowId !== "" && busyKey === null ? () => {
		      void runTakeover(`take:${firstRowId}`, "take", firstRowId);
		    } : null);
		    return () => {
		      reg(null);
		    };
		  }, [firstRowId, busyKey, registerTakeoverCommand]);
		  const subGroupNode = subRows.length > 0 ? (0, import_react.createElement)(
		    "div",
		    { className: "bt-group", key: "fs-sub" },
		    (0, import_react.createElement)(
		      "div",
		      {
		        className: `bt-pending${subOpen ? " bt-pending-open" : ""}`,
		        role: "button",
		        tabIndex: 0,
		        "aria-expanded": subOpen,
		        "aria-label": t("subagentGroup", { n: subRows.length }),
		        onClick: () => setSubOpen(!subOpen),
		        onKeyDown: (e) => {
		          if (e.key === "Enter" || e.key === " ") {
		            e.preventDefault();
		            setSubOpen(!subOpen);
		          }
		        }
		      },
		      (0, import_react.createElement)("span", { className: "bt-tag bt-tag-lowinfo" }, t("subagentBadge")),
		      (0, import_react.createElement)("span", { className: "bt-pending-title" }, t("subagentGroup", { n: subRows.length })),
		      (0, import_react.createElement)("span", { className: "bt-pending-chev", "aria-hidden": true }, "\u25B8")
		    ),
		    subOpen ? subRows.map(rowNode) : null
		  ) : null;
		  return (0, import_react.createElement)(
		    "div",
		    { className: bare === true ? "bt-bare" : "bt-card" },
		    bare === true ? null : (0, import_react.createElement)(
		      "div",
		      { className: "bt-head" },
		      (0, import_react.createElement)("span", { className: "bt-title-sec" }, t("browserTitle"))
		    ),
		    bare === true ? null : (0, import_react.createElement)("div", { className: "bt-sub" }, t("browserHint")),
		    bare === true ? null : (0, import_react.createElement)("div", { className: "bt-sub", style: { marginTop: 8, fontWeight: 600 } }, t("browserGroupLabel")),
		    (0, import_react.createElement)(
		      "div",
		      { className: "bt-chips", role: "group", "aria-label": t("browserChipAria"), style: { marginTop: 8 } },
		      ...providers.map((p) => {
		        const usable = p.supported && p.enabled;
		        return (0, import_react.createElement)(
		          "button",
		          {
		            key: p.name,
		            className: `bt-chip${sel === p.name ? " bt-chip-on" : ""}${usable ? "" : " bt-chip-off"}`,
		            disabled: !usable,
		            "aria-pressed": sel === p.name,
		            type: "button",
		            title: !usable ? t("browserDisabledTitle", { label: PROVIDER_LABEL[p.name] ?? p.name }) : p.supported && p.note !== "" ? p.note : void 0,
		            onClick: () => {
		              setSel(p.name);
		              setOpenId(null);
		              setCwdSel(null);
		              setPendingGate(null);
		              if (lists[p.name] === void 0 && loading[p.name] !== true) load(p.name);
		            }
		          },
		          (0, import_react.createElement)(ProviderIcon, { name: p.name, size: 13 }),
		          (0, import_react.createElement)("span", { className: "bt-chip-label" }, PROVIDER_LABEL[p.name] ?? p.name),
		          (0, import_react.createElement)("span", { className: "bt-chip-count" }, p.sessions >= 0 ? String(p.sessions) : "\u2026")
		        );
		      })
		    ),
		    sel === null || list === void 0 ? (0, import_react.createElement)("div", { className: "bt-sub bt-fs-empty" }, sel === null ? t("browserPick") : t("loading")) : [
		      (0, import_react.createElement)(
		        "div",
		        { className: "bt-inbox-toolbar", key: "fs-bar" },
		        (0, import_react.createElement)("input", {
		          className: "bt-filter",
		          type: "search",
		          value: query,
		          placeholder: t("filterSessionsPlaceholder"),
		          "aria-label": t("filterSessionsAria"),
		          title: t("filterSessionsAria"),
		          onChange: (e) => {
		            setQuery(e.target.value);
		          }
		        }),
		        (0, import_react.createElement)("button", {
		          className: "bt-btn",
		          type: "button",
		          disabled: loading[provider] === true,
		          onClick: () => {
		            setOpenId(null);
		            load(provider);
		          }
		        }, loading[provider] === true ? t("loading") : t("refresh")),
		        // 「运行中」筛选 chip（0.26 第三波接线）：runningIds 缺席（旧宿主）= 状态不可知
		        // → 停用态如实标注；在场（含空集）→ 可筛，计数 = 当前列表内的有证据行数
		        (0, import_react.createElement)(
		          "button",
		          {
		            className: `bt-chip${runOnly ? " bt-chip-on" : ""}`,
		            type: "button",
		            disabled: runningIds === null,
		            "aria-pressed": runOnly,
		            title: runningIds === null ? t("runChipUnknownTitle") : t("runChipTitle"),
		            onClick: () => setRunOnly((v) => !v)
		          },
		          (0, import_react.createElement)("span", { className: "bt-chip-label" }, t("runChip")),
		          (0, import_react.createElement)(
		            "span",
		            { className: "bt-chip-count" },
		            String(runningIds !== null ? list.sessions.filter((r) => runningSet.has(r.id)).length : 0)
		          )
		        )
		      ),
		      // 接管预检「带伤接管」待确认门（0.26 第三波接线）：wounds 逐条可读 +
		      // 「仍要接管」（confirmed=true 跳过预检直投）与「取消」两个出路；decline 不成门直接拦停
		      // 待确认门走三色闭集的黄（0.27-13）；真机轮发现误用 info（中性注记类）当场归位
		      pendingGate !== null ? (() => {
		        const wounds = gateWounds(pendingGate.card);
		        const groupOrder = ["integrity", "scene", "reader"];
		        const groupLabels = lang === "en" ? { integrity: "Log integrity", scene: "File scene", reader: "Reader fidelity" } : { integrity: "\u65E5\u5FD7\u5B8C\u6574\u6027", scene: "\u6587\u4EF6\u73B0\u573A", reader: "\u8BFB\u53D6\u5668\u964D\u7EA7" };
		        const groups = groupOrder.map((kind) => ({ kind, items: wounds.filter((w) => w.kind === kind) })).filter((g) => g.items.length > 0);
		        return (0, import_react.createElement)(
		          "div",
		          { className: "bt-banner-warn bt-preflight-gate", key: "pf-gate", style: { display: "grid", gap: 4 } },
		          (0, import_react.createElement)("span", { className: "bt-preflight-title" }, t("preflightWoundedBanner", { n: wounds.length })),
		          gateBasis(pendingGate.card) !== "" ? (0, import_react.createElement)("span", { className: "bt-preflight-basis" }, gateBasis(pendingGate.card)) : null,
		          ...groups.map((g) => (0, import_react.createElement)(
		            "div",
		            { key: g.kind, className: "bt-preflight-group", role: "group" },
		            (0, import_react.createElement)("div", { className: "bt-preflight-group-h" }, `${groupLabels[g.kind]} \xB7 ${g.items.length}`),
		            ...g.items.map((w, i) => (0, import_react.createElement)(
		              "div",
		              {
		                key: `${g.kind}-${i}`,
		                className: "bt-preflight-line",
		                role: "listitem"
		              },
		              (0, import_react.createElement)("span", { className: `bt-preflight-dot${g.kind === "integrity" ? " bt-preflight-dot-sev" : ""}` }),
		              (0, import_react.createElement)(
		                "span",
		                null,
		                `[${w.kind}] `,
		                w.item !== "" ? w.item : w.detail,
		                w.item !== "" && w.detail !== "" ? ` \u2014 ${w.detail}` : null
		              )
		            ))
		          )),
		          (0, import_react.createElement)(
		            "div",
		            { style: { display: "flex", gap: 8, marginTop: 6 } },
		            (0, import_react.createElement)("button", {
		              className: "bt-btn bt-btn-xs bt-btn-primary",
		              type: "button",
		              disabled: busyKey !== null,
		              onClick: () => {
		                const g = pendingGate;
		                setPendingGate(null);
		                void runTakeover(g.key, g.mode, g.id, true);
		              }
		            }, t("preflightProceedBtn")),
		            (0, import_react.createElement)("button", {
		              className: "bt-btn bt-btn-xs",
		              type: "button",
		              onClick: () => setPendingGate(null)
		            }, t("envCancel"))
		          )
		        );
		      })() : null,
		      (0, import_react.createElement)(
		        "div",
		        { className: "bt-sub bt-fs-count", key: "fs-count" },
		        list.total === 0 ? t("browserEmpty") : t("browserTotal", { m: list.total, n: list.sessions.length }),
		        list.note !== void 0 ? ` \xB7 ${t("browserNote", { note: list.note })}` : ""
		      ),
		      list.total > 0 && facets.length > 1 ? (0, import_react.createElement)(
		        "div",
		        { className: "bt-chips", key: "fs-cwd", role: "group", "aria-label": t("facetCwdAria"), style: { marginTop: 6 } },
		        ...facets.map((f) => {
		          const col = projectColor(f.cwd);
		          const on = cwdEffective === f.cwd;
		          return (0, import_react.createElement)(
		            "button",
		            {
		              key: f.cwd === "" ? "(empty)" : f.cwd,
		              className: `bt-chip${on ? " bt-chip-on" : ""}`,
		              style: on ? { borderColor: `rgba(${col.rgb},.55)`, background: `rgba(${col.rgb},.14)`, color: col.hex } : void 0,
		              "aria-pressed": on,
		              type: "button",
		              title: f.cwd === "" ? void 0 : f.cwd,
		              onClick: () => setCwdSel(on ? null : f.cwd)
		            },
		            (0, import_react.createElement)(FolderIcon, { color: col.hex }),
		            (0, import_react.createElement)("span", { className: "bt-chip-label" }, f.label),
		            (0, import_react.createElement)("span", { className: "bt-chip-count" }, String(f.count))
		          );
		        })
		      ) : null,
		      list.total > 0 && matched.length === 0 ? (0, import_react.createElement)("div", { className: "bt-banner bt-banner-info", key: "fs-nomatch" }, t("browserFilterEmpty")) : runOnly && visible.length === 0 && subRows.length === 0 ? (0, import_react.createElement)("div", { className: "bt-banner bt-banner-info", key: "fs-runempty" }, t("runEmpty")) : (0, import_react.createElement)("div", { key: "fs-rows" }, visible.map(rowNode), subGroupNode)
		    ]
		  );
		}
		function CommandsGrid({ state, t }) {
		  const disabled = new Set(
		    (state?.providers ?? []).filter((p) => !p.enabled).map((p) => p.name)
		  );
		  const chip = (cmd, desc, provider, primary = false) => {
		    const off = provider !== void 0 && disabled.has(provider);
		    const label = provider !== void 0 ? PROVIDER_LABEL[provider] ?? provider : void 0;
		    return (0, import_react.createElement)(
		      "div",
		      {
		        key: cmd,
		        className: `tk-cmd${off ? " tk-cmd-off" : ""}`,
		        title: off && label !== void 0 ? t("cmdOffTitle", { label }) : void 0
		      },
		      provider !== void 0 ? (0, import_react.createElement)(ProviderIcon, { name: provider }) : (0, import_react.createElement)(
		        "span",
		        { className: "bt-icon", style: { width: 16, height: 16, background: "var(--tk-grad)" } },
		        (0, import_react.createElement)(
		          "svg",
		          { viewBox: "0 0 64 64", width: 10, height: 10, "aria-hidden": true },
		          (0, import_react.createElement)("rect", { x: 12, y: 26.5, width: 40, height: 11, rx: 5.5, fill: "#fff", transform: "rotate(-45 32 32)" })
		        )
		      ),
		      (0, import_react.createElement)("span", { className: `tk-cmd-key${primary ? " tk-cmd-key-primary" : ""}` }, cmd),
		      (0, import_react.createElement)("span", { className: "tk-cmd-desc" }, desc)
		    );
		  };
		  return (0, import_react.createElement)(
		    "div",
		    { className: "tk-cmds" },
		    chip("/handoff", t("cmdHandoffDesc"), void 0, true),
		    chip("/inbox", t("cmdInboxDesc"), void 0, true),
		    ...RESUME_PROVIDERS.map((p) => chip(`/resume-${p}`, t("cmdResumeDesc", { name: PROVIDER_LABEL[p] ?? p }), p))
		  );
		}
		var PanelBoundary = class extends import_react.Component {
		  state = { err: null };
		  static getDerivedStateFromError(err) {
		    return { err };
		  }
		  render() {
		    if (this.state.err !== null) {
		      const e = this.state.err;
		      return (0, import_react.createElement)(
		        "div",
		        { className: "bt-panel", style: themeVars() },
		        (0, import_react.createElement)("style", null, CSS),
		        (0, import_react.createElement)(
		          "div",
		          { className: "bt-card" },
		          (0, import_react.createElement)("div", { className: "bt-title" }, this.props.t("renderErrorTitle")),
		          (0, import_react.createElement)(
		            "pre",
		            { style: { fontSize: 11, whiteSpace: "pre-wrap", wordBreak: "break-word", margin: 0, lineHeight: 1.5 } },
		            e.stack ?? e.message ?? String(this.state.err)
		          )
		        )
		      );
		    }
		    return this.props.children;
		  }
		};
		function useLocaleSync(locale) {
		  (0, import_react.useSyncExternalStore)(
		    (cb) => {
		      try {
		        return locale?.subscribe(cb) ?? (() => {
		        });
		      } catch {
		        return (() => {
		        });
		      }
		    },
		    () => {
		      try {
		        return locale?.getSnapshot().revision ?? 0;
		      } catch {
		        return 0;
		      }
		    }
		  );
		}
		function useTakeoverPolling(sessionId) {
		  const [state, setState] = (0, import_react.useState)(null);
		  const [error, setError] = (0, import_react.useState)(null);
		  const generationRef = (0, import_react.useRef)(0);
		  const sessionRef = (0, import_react.useRef)(sessionId);
		  sessionRef.current = sessionId;
		  const reload = () => {
		    const gen = ++generationRef.current;
		    void getState(sessionRef.current).then(
		      (s) => {
		        if (gen !== generationRef.current) return;
		        setState(s);
		        setError(null);
		      },
		      (e) => {
		        if (gen !== generationRef.current) return;
		        setError(e instanceof Error ? e.message : String(e));
		      }
		    );
		  };
		  (0, import_react.useEffect)(reload, []);
		  (0, import_react.useEffect)(() => {
		    const timer = window.setInterval(() => {
		      try {
		        if (document.visibilityState === "visible") reload();
		      } catch {
		      }
		    }, 3e4);
		    return () => {
		      window.clearInterval(timer);
		    };
		  }, []);
		  return { state, setState, error, setError, reload, generationRef };
		}
		var PANEL_VERSION = true ? "v0.26.0" : "v?";
		var NOTICE_TTL_MS = 8e3;
		function codedError(code, error) {
		  const e = new Error(error);
		  e.code = typeof code === "string" && code !== "" ? code : void 0;
		  return e;
		}
		function failCodeOf(e) {
		  if (!(e instanceof Error)) return void 0;
		  const c = e.code;
		  return typeof c === "string" && c !== "" ? c : void 0;
		}
		function errorMessage(e) {
		  return e instanceof Error ? e.message : String(e);
		}
		function failBannerText(code, error, lang) {
		  if (typeof code === "string" && code !== "") {
		    return `${failCodeText(code, lang)}\uFF08${code}\uFF09`;
		  }
		  return error;
		}
		function filterCommands(commands, query) {
		  const q = query.trim().toLowerCase();
		  if (q === "") return [...commands];
		  return commands.filter((c) => `${c.label}
		${c.keywords}`.toLowerCase().includes(q));
		}
		function paletteMove(index, count, key) {
		  if (count <= 0) return 0;
		  const last = count - 1;
		  const next = key === "ArrowDown" ? index >= last ? 0 : index + 1 : key === "ArrowUp" ? index <= 0 ? last : index - 1 : key === "Home" ? 0 : key === "End" ? last : index;
		  return Math.min(Math.max(next, 0), last);
		}
		function gChordView(key) {
		  const k = key.toLowerCase();
		  return k === "i" ? "inbox" : k === "b" ? "browse" : k === "h" ? "send" : k === "m" ? "memory" : k === "?" ? "guide" : null;
		}
		function cursorStep(order, current, dir) {
		  const n = order.length;
		  if (n === 0) return null;
		  const i = current !== null ? order.indexOf(current) : -1;
		  if (i === -1) return dir === "j" ? order[0] ?? null : order[n - 1] ?? null;
		  return dir === "j" ? order[(i + 1) % n] ?? null : order[(i - 1 + n) % n] ?? null;
		}
		function ringToneOf(ratio) {
		  if (ratio >= 0.85) return "critical";
		  if (ratio >= 0.7) return "warn";
		  return "idle";
		}
		function ringArcPct(ratio) {
		  if (!Number.isFinite(ratio)) return 0;
		  return Math.min(Math.max(ratio, 0), 1);
		}
		function WorkspaceBody({ t, locale, navigate, chrome, sessionId, showHelp, bounded, onOpenSettings, armAction }) {
		  useLocaleSync(locale);
		  const { state, setState, error, setError, reload, generationRef } = useTakeoverPolling(sessionId);
		  const lang = langOf2(locale);
		  const [anchors, setAnchors] = (0, import_react.useState)(null);
		  const [relayLedger, setRelayLedger] = (0, import_react.useState)(void 0);
		  (0, import_react.useEffect)(() => {
		    let alive = true;
		    void getJson("/dsh-takeover/state?anchor=1&ledger=1").then((s) => {
		      if (!alive) return;
		      setAnchors(s.anchors ?? null);
		      setRelayLedger(s.ledger);
		    }).catch(() => {
		      if (alive) {
		        setAnchors(null);
		        setRelayLedger(void 0);
		      }
		    });
		    return () => {
		      alive = false;
		    };
		  }, [sessionId]);
		  const [v3Decision, setV3Decision] = (0, import_react.useState)(null);
		  const [v3Recovery, setV3Recovery] = (0, import_react.useState)(null);
		  const ctxLevel = state?.contextHealth?.level;
		  const pickupAnomaly = (state?.rejections?.persisted ?? []).some(
		    (e) => e.stage === "pickup" && (e.reason === "drift_mismatch" || e.reason === "git_unavailable" || e.reason === "sig_tampered")
		  );
		  (0, import_react.useEffect)(() => {
		    const arm = ctxLevel === "warn" || ctxLevel === "critical" || pickupAnomaly;
		    if (!arm || sessionId === void 0 || sessionId === "") {
		      setV3Decision(null);
		      setV3Recovery(null);
		      return;
		    }
		    let alive = true;
		    void getJson(`/dsh-takeover/v3/decision?sessionId=${encodeURIComponent(sessionId)}`).then((d) => {
		      if (!alive) return;
		      if (d !== null && typeof d === "object" && d.ok === true) {
		        const raw = d;
		        setV3Decision({
		          ok: true,
		          color: typeof raw["color"] === "string" ? raw["color"] : "ok",
		          basis: typeof raw["basis"] === "string" ? raw["basis"] : "",
		          signals: Array.isArray(raw["signals"]) ? raw["signals"].filter((x) => typeof x === "string") : [],
		          recommendHandoff: raw["recommendHandoff"] === true
		        });
		        setV3Recovery(recoveryCardView(raw["recovery"]));
		      } else {
		        setV3Decision(null);
		        setV3Recovery(null);
		      }
		    }).catch(() => {
		      if (alive) {
		        setV3Decision(null);
		        setV3Recovery(null);
		      }
		    });
		    return () => {
		      alive = false;
		    };
		  }, [ctxLevel, pickupAnomaly, sessionId]);
		  const jumpToCard = (id) => {
		    setView("inbox");
		    setQuery(id);
		  };
		  const [onboardGone, setOnboardGone] = (0, import_react.useState)(() => {
		    try {
		      return localStorage.getItem("dsh-takeover-onboard") === "1";
		    } catch {
		      return true;
		    }
		  });
		  const [query, setQuery] = (0, import_react.useState)("");
		  const [confirmClear, setConfirmClear] = (0, import_react.useState)(false);
		  const [exportMenu, setExportMenu] = (0, import_react.useState)(false);
		  const [takeBusyId, setTakeBusyId] = (0, import_react.useState)(null);
		  const [view, setView] = (0, import_react.useState)(showHelp === true ? "guide" : "inbox");
		  (0, import_react.useEffect)(() => {
		    if (showHelp === true) setView("guide");
		  }, [showHelp]);
		  const uid = (0, import_react.useId)();
		  const headId = (k) => `${uid}h-${k}`;
		  const rootRef = (0, import_react.useRef)(null);
		  const railRef = (0, import_react.useRef)(null);
		  const filterRef = (0, import_react.useRef)(null);
		  const focusFilter = () => {
		    if (view === "inbox") {
		      filterRef.current?.focus();
		      filterRef.current?.select();
		      return;
		    }
		    setView("inbox");
		    window.setTimeout(() => {
		      filterRef.current?.focus();
		      filterRef.current?.select();
		    }, 0);
		  };
		  const [paletteOpen, setPaletteOpen] = (0, import_react.useState)(false);
		  const [paletteQuery, setPaletteQuery] = (0, import_react.useState)("");
		  const [paletteIndex, setPaletteIndex] = (0, import_react.useState)(0);
		  const [takeoverCommand2, setTakeoverCommand] = (0, import_react.useState)(null);
		  const paletteInputRef = (0, import_react.useRef)(null);
		  const paletteReturnRef = (0, import_react.useRef)(null);
		  const registerTakeoverCommand = (0, import_react.useCallback)((fn) => {
		    setTakeoverCommand(() => fn);
		  }, []);
		  const openPalette = () => {
		    paletteReturnRef.current = document.activeElement;
		    setPaletteQuery("");
		    setPaletteIndex(0);
		    setPaletteOpen(true);
		  };
		  const closePalette = () => {
		    setPaletteOpen(false);
		    const back = paletteReturnRef.current;
		    paletteReturnRef.current = null;
		    window.setTimeout(() => {
		      back?.focus();
		    }, 0);
		  };
		  (0, import_react.useEffect)(() => {
		    if (!paletteOpen) return;
		    const t2 = window.setTimeout(() => {
		      paletteInputRef.current?.focus();
		    }, 0);
		    return () => {
		      window.clearTimeout(t2);
		    };
		  }, [paletteOpen]);
		  const [cardCursor, setCardCursor] = (0, import_react.useState)(null);
		  const visibleRowsRef = (0, import_react.useRef)([]);
		  const onVisibleRows = (0, import_react.useCallback)((rs) => {
		    visibleRowsRef.current = rs;
		  }, []);
		  const gArmedRef = (0, import_react.useRef)(false);
		  const gTimerRef = (0, import_react.useRef)(void 0);
		  const disarmG = () => {
		    gArmedRef.current = false;
		    window.clearTimeout(gTimerRef.current);
		  };
		  const armG = () => {
		    gArmedRef.current = true;
		    window.clearTimeout(gTimerRef.current);
		    gTimerRef.current = window.setTimeout(disarmG, 1200);
		  };
		  const moveCursor = (dir) => {
		    setCardCursor((prev) => cursorStep(visibleRowsRef.current.map((r) => r.id), prev, dir));
		  };
		  (0, import_react.useEffect)(() => {
		    if (cardCursor === null) return;
		    const el = rootRef.current?.querySelector(`[data-pending-id="${cardCursor}"]`);
		    el?.scrollIntoView({ block: "nearest" });
		  }, [cardCursor]);
		  const onRootKeyDown = (e) => {
		    const cmdK = (e.metaKey || e.ctrlKey) && !e.altKey && (e.key === "k" || e.key === "K");
		    if (paletteOpen) {
		      if (e.key === "Escape" || cmdK) {
		        e.preventDefault();
		        e.stopPropagation();
		        closePalette();
		        return;
		      }
		      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
		        e.preventDefault();
		        e.stopPropagation();
		        setPaletteIndex(paletteMove(paletteIndexSafe, filteredCommands.length, e.key));
		        return;
		      }
		      if (e.key === "Enter") {
		        e.preventDefault();
		        e.stopPropagation();
		        const cmd = filteredCommands[paletteIndexSafe];
		        if (cmd !== void 0) runPaletteCommand(cmd);
		        return;
		      }
		      if (paletteQuery === "" && /^[1-9]$/.test(e.key)) {
		        e.preventDefault();
		        e.stopPropagation();
		        const cmd = filteredCommands[Number(e.key) - 1];
		        if (cmd !== void 0) runPaletteCommand(cmd);
		        return;
		      }
		      return;
		    }
		    if (cmdK) {
		      e.preventDefault();
		      e.stopPropagation();
		      openPalette();
		      return;
		    }
		    const kbEl = e.target;
		    const kbTag = kbEl?.tagName ?? "";
		    const kbEditable = kbTag === "INPUT" || kbTag === "TEXTAREA" || kbTag === "SELECT" || kbEl?.isContentEditable === true;
		    if (!e.metaKey && !e.ctrlKey && !e.altKey) {
		      if (gArmedRef.current) {
		        disarmG();
		        const chord = gChordView(e.key);
		        if (!kbEditable && chord !== null) {
		          e.preventDefault();
		          e.stopPropagation();
		          setView(chord);
		          return;
		        }
		      } else if (!kbEditable && (e.key === "g" || e.key === "G")) {
		        armG();
		        return;
		      }
		    }
		    if (!kbEditable && view === "inbox" && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === "j" || e.key === "J" || e.key === "k" || e.key === "K")) {
		      moveCursor(e.key === "j" || e.key === "J" ? "j" : "k");
		      return;
		    }
		    if (!kbEditable && view === "inbox" && !e.metaKey && !e.ctrlKey && !e.altKey && e.key === "Enter" && cardCursor !== null) {
		      const row = visibleRowsRef.current.find((r) => r.id === cardCursor);
		      if (row !== void 0) {
		        e.preventDefault();
		        e.stopPropagation();
		        takeInbox(row);
		        return;
		      }
		    }
		    if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
		    const el = e.target;
		    const tag = el?.tagName ?? "";
		    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el?.isContentEditable === true) return;
		    e.preventDefault();
		    focusFilter();
		  };
		  const [clearBusy, setClearBusy] = (0, import_react.useState)(false);
		  const [notice, setNotice] = (0, import_react.useState)(null);
		  const noticeTimer = (0, import_react.useRef)(void 0);
		  const showNotice = (msg, tone = "ok") => {
		    setNotice({ tone, text: msg });
		    window.clearTimeout(noticeTimer.current);
		    noticeTimer.current = window.setTimeout(() => setNotice(null), NOTICE_TTL_MS);
		  };
		  const takeInbox = (p) => {
		    if (takeBusyId !== null) return;
		    setTakeBusyId(p.id);
		    const withSeat = sessionId !== void 0 && sessionId !== "" ? { sessionId } : {};
		    void post("/dsh-takeover/takeover", { mode: "inbox", reference: p.id, ...withSeat }).then((r) => {
		      if (!r.ok) throw codedError(r.code, r.error);
		      if (r.state !== void 0) {
		        setState(r.state);
		        setError(null);
		      }
		      const switched = navigate(r.sessionId);
		      showNotice(t(switched ? "deliveredNoticeNav" : "deliveredNotice", { title: r.title }));
		      return void 0;
		    }).catch((e) => showNotice(failBannerText(failCodeOf(e), errorMessage(e), lang), "err")).finally(() => setTakeBusyId(null));
		  };
		  const [lifeboatBusy, setLifeboatBusy] = (0, import_react.useState)(false);
		  const [rescueHtml, setRescueHtml] = (0, import_react.useState)(null);
		  const lifeboatDirect = (sections) => {
		    if (lifeboatBusy || sessionId === void 0 || sessionId === "") return;
		    setLifeboatBusy(true);
		    const gen = ++generationRef.current;
		    const startedAt = Date.now();
		    void post(
		      "/dsh-takeover/lifeboat",
		      { sessionId, ...sections !== void 0 ? { sections } : {} }
		    ).then((r) => {
		      if (gen !== generationRef.current) return;
		      if (!r.ok) throw codedError(r.code, r.error);
		      if (r.state !== void 0) {
		        setState(r.state);
		        setError(null);
		      }
		      if (r.rescue !== void 0) {
		        try {
		          setRescueHtml(renderRescueReport(r.rescue.snapshot, void 0, {
		            plan: r.rescue.plan,
		            id: r.id,
		            lang,
		            elapsedMs: Date.now() - startedAt,
		            sections,
		            synced: r.synced?.ok === true,
		            syncError: r.synced?.ok === false ? r.synced.error : void 0
		          }));
		        } catch {
		          setRescueHtml(null);
		        }
		      }
		      const syncedOk = r.synced === void 0 || r.synced.ok === true;
		      showNotice(
		        t("lifeboatNotice", { id: r.id }) + (r.synced !== void 0 ? r.synced.ok === true ? t("lifeboatSynced") : `\uFF1B${t("lifeboatSyncFail")}\uFF1A${r.synced.error ?? ""}` : ""),
		        syncedOk ? "ok" : "warn"
		      );
		      return void 0;
		    }).catch((e) => {
		      if (gen !== generationRef.current) return;
		      showNotice(failBannerText(failCodeOf(e), errorMessage(e), lang), "err");
		    }).finally(() => setLifeboatBusy(false));
		  };
		  const [depositBusy, setDepositBusy] = (0, import_react.useState)(false);
		  const depositDirect = (sections) => {
		    if (depositBusy || sessionId === void 0 || sessionId === "") return;
		    setDepositBusy(true);
		    void post("/dsh-takeover/send", { sessionId, target: "any", lang, ...sections !== void 0 ? { sections } : {} }).then((r) => {
		      if (!r.ok) throw codedError(r.code, r.error);
		      showNotice(t("sentNotice"));
		      return void 0;
		    }).catch((e) => showNotice(failBannerText(failCodeOf(e), errorMessage(e), lang), "err")).finally(() => setDepositBusy(false));
		  };
		  const [preview, setPreview] = (0, import_react.useState)(null);
		  const [previewBusy, setPreviewBusy] = (0, import_react.useState)(false);
		  const [previewMode, setPreviewMode] = (0, import_react.useState)("lifeboat");
		  const openPreview = (mode) => {
		    if (sessionId === void 0 || sessionId === "" || previewBusy) return;
		    setPreviewBusy(true);
		    void post(
		      "/dsh-takeover/lifeboat",
		      { sessionId, preview: true }
		    ).then((r) => {
		      if (!r.ok || r.preview === void 0 || typeof r.preview !== "object") throw new Error(r.ok === false ? r.error : "\u9884\u89C8\u9762\u7F3A\u5E2D");
		      setPreviewMode(mode);
		      setPreview(r.preview);
		      return void 0;
		    }).catch(() => {
		      if (mode === "lifeboat") lifeboatDirect();
		      else depositDirect();
		    }).finally(() => setPreviewBusy(false));
		  };
		  const openLifeboatPreview = () => openPreview("lifeboat");
		  (0, import_react.useEffect)(() => {
		    if (armAction !== "lifeboat" && armAction !== "deposit") return;
		    openPreview(armAction === "deposit" ? "send" : "lifeboat");
		  }, []);
		  const confirmPreview = (sections) => {
		    const mode = previewMode;
		    setPreview(null);
		    if (mode === "lifeboat") lifeboatDirect(sections);
		    else depositDirect(sections);
		  };
		  const clear = () => {
		    if (!confirmClear) {
		      setConfirmClear(true);
		      setTimeout(() => {
		        setConfirmClear(false);
		      }, 6e3);
		      return;
		    }
		    setConfirmClear(false);
		    setClearBusy(true);
		    void post("/dsh-takeover/clear-archived", {}).then((r) => {
		      if (!r.ok) throw codedError(r.code, r.error);
		      reload();
		      showNotice(t("clearedNotice", { n: r.cleared }));
		      return void 0;
		    }).catch((e) => {
		      showNotice(failBannerText(failCodeOf(e), errorMessage(e), lang), "err");
		    }).finally(() => {
		      setClearBusy(false);
		    });
		  };
		  const [dismissBusyId, setDismissBusyId] = (0, import_react.useState)(null);
		  const dismiss = (p) => {
		    if (dismissBusyId !== null) return;
		    setDismissBusyId(p.id);
		    void post("/dsh-takeover/dismiss-pending", { id: p.id }).then((r) => {
		      if (!r.ok) throw new Error(r.error);
		      showNotice(t("dismissedNotice", { id: p.id }));
		      reload();
		      return void 0;
		    }).catch((e) => setError(e instanceof Error ? e.message : String(e))).finally(() => setDismissBusyId(null));
		  };
		  const [pinBusyId, setPinBusyId] = (0, import_react.useState)(null);
		  const pinToggle = (p, wantPin) => {
		    if (pinBusyId !== null) return;
		    setPinBusyId(p.id);
		    void post(wantPin ? "/dsh-takeover/pin" : "/dsh-takeover/unpin", { id: p.id }).then((r) => {
		      if (!r.ok) throw new Error(r.error);
		      showNotice(t(wantPin ? "pinnedNotice" : "unpinnedNotice", { id: p.id }));
		      reload();
		      return void 0;
		    }).catch((e) => setError(e instanceof Error ? e.message : String(e))).finally(() => setPinBusyId(null));
		  };
		  const pin = (p) => pinToggle(p, true);
		  const unpin = (p) => pinToggle(p, false);
		  const [restoreBusyId, setRestoreBusyId] = (0, import_react.useState)(null);
		  const restoreArchived = (id) => {
		    if (restoreBusyId !== null) return;
		    setRestoreBusyId(id);
		    void post("/dsh-takeover/restore-archived", { id }).then((r) => {
		      if (!r.ok) throw codedError(r.code, r.error);
		      showNotice(t("restoredNotice", { id, n: r.moved }));
		      reload();
		      return void 0;
		    }).catch((e) => showNotice(failBannerText(failCodeOf(e), errorMessage(e), lang), "err")).finally(() => setRestoreBusyId(null));
		  };
		  const [includeBody, setIncludeBody] = (0, import_react.useState)(false);
		  const [bodyHits, setBodyHits] = (0, import_react.useState)(null);
		  const [bodyBusy, setBodyBusy] = (0, import_react.useState)(false);
		  const [bodyErr, setBodyErr] = (0, import_react.useState)(null);
		  (0, import_react.useEffect)(() => {
		    const q = query.trim();
		    if (!includeBody || q === "") {
		      setBodyHits(null);
		      setBodyErr(null);
		      setBodyBusy(false);
		      return void 0;
		    }
		    let alive = true;
		    setBodyBusy(true);
		    const timer = window.setTimeout(() => {
		      void getJson(
		        `/dsh-takeover/state?q=${encodeURIComponent(q)}&includeBody=1`
		      ).then((s) => {
		        if (!alive) return;
		        const iq = s.inboxQuery;
		        const m = /* @__PURE__ */ new Map();
		        if (iq !== null && typeof iq === "object") {
		          for (const h of Array.isArray(iq.hits) ? iq.hits : []) {
		            if (h !== null && typeof h === "object" && typeof h.id === "string") {
		              m.set(h.id, Array.isArray(h.lines) ? h.lines.filter((l) => typeof l === "string") : []);
		            }
		          }
		        }
		        setBodyHits(m);
		        setBodyErr(null);
		        return void 0;
		      }).catch((e) => {
		        if (!alive) return;
		        setBodyHits(/* @__PURE__ */ new Map());
		        setBodyErr(e instanceof Error ? e.message : String(e));
		      }).finally(() => {
		        if (alive) setBodyBusy(false);
		      });
		    }, 300);
		    return () => {
		      alive = false;
		      window.clearTimeout(timer);
		    };
		  }, [query, includeBody]);
		  const archivedCount = state?.archivedCount ?? 0;
		  const envelopeChars = state !== null ? envelopeCharsOf(state) : null;
		  const coverage = state !== null ? coverageTextOf(state) : null;
		  const ctxHealth = contextHealthOf(state);
		  const exportNotes = () => ({
		    top: t("exportNoteTop"),
		    missing: t("exportSectionMissing")
		  });
		  const exportOne = (p) => {
		    try {
		      downloadText(`${p.id}.md`, cardMarkdown(p, exportNotes()));
		    } catch (e) {
		      setError(e instanceof Error ? e.message : String(e));
		    }
		  };
		  const exportAll = () => {
		    if (state === null || state.pending.length === 0) return;
		    try {
		      downloadText(`handoff-pending-${exportStamp()}.md`, pendingListMarkdown(state.pending, exportNotes()));
		    } catch (e) {
		      setError(e instanceof Error ? e.message : String(e));
		    }
		  };
		  const exportHtmlReport = () => {
		    if (state === null) return;
		    try {
		      const d = /* @__PURE__ */ new Date();
		      downloadText(
		        `handoff-report-${exportStamp(d)}.html`,
		        buildReportHtml(state, reportWords(lang), lang, absTime(d.toISOString())),
		        "text/html;charset=utf-8"
		      );
		    } catch (e) {
		      setError(e instanceof Error ? e.message : String(e));
		    }
		  };
		  const paletteCommandsRaw = [
		    { id: "view-inbox", label: t("navInbox"), keywords: "inbox \u6536\u4EF6\u7BB1 \u53D6\u4EF6 \u8FC7\u6EE4", run: () => setView("inbox") },
		    { id: "view-browse", label: t("navBrowser"), keywords: "browse sessions \u4F1A\u8BDD \u6D4F\u89C8\u5668", run: () => setView("browse") },
		    { id: "view-send", label: t("sendTitle"), keywords: "send handoff deposit \u4EA4\u63A5 \u5BC4\u5B58", run: () => setView("send") },
		    { id: "view-memory", label: t("memoryTitle"), keywords: "memory \u8BB0\u5FC6 \u5FEB\u7167", run: () => setView("memory") },
		    { id: "view-guide", label: t("navGuide"), keywords: "guide help \u6307\u5357 \u5E2E\u52A9 faq", run: () => setView("guide") },
		    ...takeoverCommand2 !== null ? [{
		      id: "takeover",
		      label: t("cmdTakeover"),
		      keywords: t("cmdTakeoverKeywords"),
		      run: () => {
		        setView("browse");
		        takeoverCommand2();
		      }
		    }] : [],
		    { id: "export-all", label: t("exportAll"), keywords: "export md \u5168\u90E8 \u5BFC\u51FA", run: () => exportAll() },
		    { id: "export-html", label: t("exportHtml"), keywords: "export html report \u5BFC\u51FA \u62A5\u544A", run: () => exportHtmlReport() },
		    ...onOpenSettings !== void 0 ? [{
		      id: "settings",
		      label: t("cmdSettings"),
		      keywords: t("cmdSettingsKeywords"),
		      run: () => {
		        onOpenSettings();
		      }
		    }] : []
		  ];
		  const paletteCommands = paletteCommandsRaw.map((c, i) => ({ ...c, hint: String(i + 1) }));
		  const filteredCommands = filterCommands(paletteCommands, paletteQuery);
		  const paletteIndexSafe = Math.min(paletteIndex, Math.max(filteredCommands.length - 1, 0));
		  const runPaletteCommand = (cmd) => {
		    closePalette();
		    cmd.run();
		  };
		  const pendingCount = state?.pending.length ?? 0;
		  const frontHome = state === null ? void 0 : [...state.providers].filter((p) => p.supported && p.enabled && p.sessions > 0).sort((a, b) => b.sessions - a.sessions)[0];
		  const ctxAlert = ctxHealth !== null && (ctxHealth.level === "warn" || ctxHealth.level === "critical") ? {
		    level: ctxHealth.level,
		    text: ctxHealth.level === "critical" ? "!!" : "!",
		    title: t("contextBadgeTitle", { level: t(ctxHealth.level === "critical" ? "contextLevelCritical" : "contextLevelWarn") })
		  } : void 0;
		  const navItems = [
		    { k: "inbox", label: t("navInbox"), icon: NAV_ICONS.inbox, badge: state !== null ? pendingCount : void 0, hot: pendingCount > 0, badgeTitle: t("pendingDirHint"), alert: ctxAlert },
		    {
		      k: "browse",
		      label: t("navBrowser"),
		      icon: NAV_ICONS.browser,
		      badge: frontHome?.sessions,
		      badgeTitle: frontHome !== void 0 ? t("navBrowserBadgeTitle", { label: PROVIDER_LABEL[frontHome.name] ?? frontHome.name }) : void 0
		    },
		    { k: "send", label: t("sendTitle"), icon: NAV_ICONS.send },
		    { k: "memory", label: t("memoryTitle"), icon: NAV_ICONS.memory }
		  ];
		  const RAIL_ORDER = ["inbox", "browse", "send", "memory", "guide"];
		  const onRailKeyDown = (e) => {
		    const i = RAIL_ORDER.indexOf(view);
		    const n = RAIL_ORDER.length;
		    const next = e.key === "ArrowDown" ? RAIL_ORDER[(i + 1) % n] : e.key === "ArrowUp" ? RAIL_ORDER[(i - 1 + n) % n] : e.key === "Home" ? RAIL_ORDER[0] : e.key === "End" ? RAIL_ORDER[n - 1] : void 0;
		    if (next === void 0) return;
		    e.preventDefault();
		    setView(next);
		    railRef.current?.querySelector(`[data-view="${next}"]`)?.focus();
		  };
		  const navKeys = { inbox: "G I", browse: "G B", send: "G H", memory: "G M", guide: "G ?" };
		  const navButton = (item) => (0, import_react.createElement)(
		    "button",
		    {
		      key: item.k,
		      className: "tk-navitem",
		      type: "button",
		      "data-view": item.k,
		      "aria-pressed": view === item.k,
		      onClick: () => setView(item.k)
		    },
		    (0, import_react.createElement)("span", { className: "tk-ic", "aria-hidden": true, dangerouslySetInnerHTML: { __html: item.icon } }),
		    (0, import_react.createElement)("span", { className: "tk-navlabel" }, item.label),
		    item.badge !== void 0 ? (0, import_react.createElement)("span", { className: `tk-badge${item.hot === true ? " tk-badge-hot" : ""}`, title: item.badgeTitle }, String(item.badge)) : null,
		    // 上下文预警角标（0.26 集成接线）：与计数徽标并列的语义色徽标（warn 黄 / critical 红）
		    item.alert !== void 0 ? (0, import_react.createElement)("span", { className: `tk-badge ${item.alert.level === "critical" ? "tk-badge-err" : "tk-badge-warn"}`, title: item.alert.title }, item.alert.text) : null,
		    (0, import_react.createElement)("span", { className: "tk-navkey", "aria-hidden": true }, navKeys[item.k])
		  );
		  const head = (k, title, sub, actions) => (0, import_react.createElement)(
		    "div",
		    { className: "tk-head" },
		    (0, import_react.createElement)(
		      "div",
		      { className: "tk-head-text" },
		      (0, import_react.createElement)("h2", { className: "tk-h", id: headId(k) }, title),
		      (0, import_react.createElement)("p", { className: "tk-p" }, sub)
		    ),
		    actions.some((a) => a !== null) ? (0, import_react.createElement)("div", { className: "tk-head-acts" }, ...actions) : null
		  );
		  const stripNodes = [
		    error !== null ? (0, import_react.createElement)("div", { key: "err", className: "bt-banner bt-banner-err" }, error) : null,
		    // 操作回执统一横幅（0.27 功能13）：三色闭集类名随 tone 落 --tk-* token；role=status
		    // 让读屏播报且给测试一个与旧错误横幅（bt-banner-err 无 role）可区分的断言锚点
		    notice !== null ? (0, import_react.createElement)("div", { key: "notice", className: `bt-banner bt-banner-${notice.tone}`, role: "status" }, notice.text) : null,
		    // 上下文预警条（0.26 集成接线 §5.3）：warn/critical 才出——依据如实引用探针 basis
		    // 与触发器，动作按钮 POST 既有端点（critical→救生艇 /dsh-takeover/lifeboat，
		    // warn→寄存 /dsh-takeover/send）；无座位挂载只有文字没有按钮
		    ctxHealth !== null && (ctxHealth.level === "warn" || ctxHealth.level === "critical") ? (0, import_react.createElement)(
		      "div",
		      {
		        key: "ctx",
		        className: `bt-banner${ctxHealth.level === "critical" ? " bt-banner-err" : " bt-banner-warn"}`,
		        style: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }
		      },
		      (0, import_react.createElement)(
		        "span",
		        { style: { flex: "1 1 220px", minWidth: 0 } },
		        `${t("contextStripLead")} ${ctxHealth.basis}`,
		        ctxHealth.triggers.length > 0 ? `\uFF1B${ctxHealth.triggers.join("\uFF1B")}` : ""
		      ),
		      sessionId !== void 0 && sessionId !== "" && ctxHealth.level === "critical" ? (0, import_react.createElement)("button", {
		        className: "bt-btn bt-btn-xs",
		        type: "button",
		        disabled: lifeboatBusy || previewBusy,
		        onClick: openLifeboatPreview,
		        title: t("lifeboatTitle")
		      }, lifeboatBusy ? t("lifeboatBusy") : t("contextStripLifeboatBtn")) : null,
		      sessionId !== void 0 && sessionId !== "" && ctxHealth.level === "warn" ? (0, import_react.createElement)("button", {
		        className: "bt-btn bt-btn-xs",
		        type: "button",
		        disabled: depositBusy || previewBusy,
		        onClick: () => openPreview("send"),
		        title: t("contextStripDepositTitle")
		      }, depositBusy ? t("sendBusy") : t("contextStripDepositBtn")) : null
		    ) : null,
		    // 0.3 择时决策块（v3/decision）：预警态且服务端给出决策时，紧跟预警条呈现
		    // 「继续背 vs 现在交接」的可操作依据；不重复 basis（预警条已有），只补信号与建议。
		    // 拉取失败/非预警态 → v3Decision=null → 零渲染，预警条原样保留。
		    v3Decision !== null && v3Decision.ok ? (0, import_react.createElement)(
		      "div",
		      {
		        key: "v3decision",
		        className: "bt-banner bt-banner-info",
		        style: { display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" },
		        "data-v3": "decision",
		        "data-color": v3Decision.color
		      },
		      (0, import_react.createElement)(
		        "span",
		        { style: { fontWeight: 600, flex: "1 1 200px", minWidth: 0 } },
		        `${t("contextStripLead")} ${typeof v3Decision.basis === "string" ? v3Decision.basis : ""}`
		      ),
		      Array.isArray(v3Decision.signals) && v3Decision.signals.length > 0 ? (0, import_react.createElement)("span", { style: { fontSize: 11, color: "var(--tk-mut)" } }, v3Decision.signals.join(" \xB7 ")) : null,
		      (0, import_react.createElement)(
		        "span",
		        { style: { fontSize: 11, color: "var(--tk-mut)" } },
		        v3Decision.recommendHandoff ? t("contextStripDepositTitle") : t("contextStripLifeboatTitle")
		      )
		    ) : null,
		    // 0.3 旗舰3 恢复卡块（decision 响应附带的 recovery）：预警态/取件异常时呈现可操作
		    // 恢复步骤（clone/checkout/apply/test——blocked 步骤标注，不隐藏）。步骤与命令串是
		    // 服务端数据非指令，本面板只展示不执行；卡缺席/规整失败 → v3Recovery=null → 零渲染。
		    v3Recovery !== null ? (0, import_react.createElement)(
		      "div",
		      {
		        key: "v3recovery",
		        className: "bt-banner bt-banner-info",
		        style: { display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" },
		        "data-v3": "recovery",
		        "data-trigger": v3Recovery.trigger
		      },
		      (0, import_react.createElement)(
		        "span",
		        { style: { fontWeight: 600, flex: "1 1 200px", minWidth: 0 } },
		        `${t("recoveryCardLead")} ${v3Recovery.basis}`
		      ),
		      v3Recovery.steps.length > 0 ? (0, import_react.createElement)(
		        "span",
		        { style: { fontSize: 11, color: "var(--tk-mut)" } },
		        v3Recovery.steps.map((s) => `${s.title}${s.blocked ? `\uFF08${t("recoveryCardBlocked")}\uFF09` : ""}${s.action !== void 0 ? `\uFF1A${s.action}` : ""}`).join(" \u2192 ")
		      ) : null,
		      v3Recovery.unknowns.length > 0 ? (0, import_react.createElement)(
		        "span",
		        { style: { fontSize: 11, color: "var(--tk-mut)" } },
		        `${t("recoveryCardUnknowns")}\uFF1A${v3Recovery.unknowns.join("\uFF1B")}`
		      ) : null
		    ) : null,
		    // 0.3 爆款点：抢出成功后就地呈现可视化抢救报告（服务端 rescue 数据源 + 本模块全量转义）。
		    // 模块的 HTML 已全量转义（卡面文本是数据不是指令），dangerouslySetInnerHTML 安全；
		    // 关闭即清 state。无 rescue 数据时零渲染，不影响原有一行绿横幅。
		    rescueHtml !== null ? (0, import_react.createElement)(
		      "div",
		      { key: "rescue-report", style: { position: "relative" } },
		      (0, import_react.createElement)("button", {
		        type: "button",
		        className: "bt-btn bt-btn-xs",
		        style: { position: "absolute", top: 4, right: 4 },
		        "aria-label": t("envCancel"),
		        onClick: () => setRescueHtml(null)
		      }, "\xD7"),
		      (0, import_react.createElement)("div", { dangerouslySetInnerHTML: { __html: rescueHtml } })
		    ) : null,
		    // 新手三步引导条（仅浮层挂载；「知道了」后 localStorage 记住不再出现）
		    bounded === true && onboardGone === false ? (0, import_react.createElement)(
		      "div",
		      { key: "onboard", className: "bt-card", style: { borderColor: "var(--bt-a)" } },
		      (0, import_react.createElement)(
		        "div",
		        { style: { display: "grid", gap: 4, fontSize: 12 } },
		        (0, import_react.createElement)("span", { style: { fontWeight: 600 } }, t("popoverSubtitle")),
		        (0, import_react.createElement)("span", null, `\u2460 ${t("onboard1")} \u2192 \u2461 ${t("onboard2")} \u2192 \u2462 ${t("onboard3")}`)
		      ),
		      (0, import_react.createElement)(
		        "div",
		        { style: { display: "flex", justifyContent: "flex-end", marginTop: 6 } },
		        (0, import_react.createElement)("button", {
		          className: "bt-btn bt-btn-xs",
		          onClick: () => {
		            setOnboardGone(true);
		            try {
		              localStorage.setItem("dsh-takeover-onboard", "1");
		            } catch {
		            }
		          }
		        }, t("onboardDone"))
		      )
		    ) : null
		  ];
		  const strips = stripNodes.some((n) => n !== null) ? (0, import_react.createElement)("div", { className: "tk-strips" }, ...stripNodes) : null;
		  const section2 = (k, title, sub, actions, body) => (0, import_react.createElement)(
		    "section",
		    {
		      key: k,
		      className: `tk-view${view === k ? " tk-view-on" : ""}${k === "guide" ? " tk-view-guide" : ""}`,
		      "data-v": k,
		      "aria-labelledby": headId(k),
		      hidden: view !== k
		    },
		    head(k, title, sub, actions),
		    view === k ? strips : null,
		    (0, import_react.createElement)("div", { className: "tk-scroll" }, ...body)
		  );
		  const tile = (key, value, label, color, tone, title) => (0, import_react.createElement)(
		    "div",
		    { key, className: `tk-tile${tone !== "" ? ` tk-tile-${tone}` : ""}`, style: { "--tk-tc": color }, title },
		    (0, import_react.createElement)("span", { className: "tk-tile-lab" }, label),
		    " ",
		    (0, import_react.createElement)("b", { className: "tk-tile-num" }, value)
		  );
		  const rejected = rejectionCount(state);
		  const doctor = state?.doctor;
		  const doctorIssues = Array.isArray(doctor?.issues) ? doctor.issues : [];
		  const doctorErr = doctorIssues.filter((i) => i.severity === "error").length;
		  const doctorWarn = doctorIssues.filter((i) => i.severity === "warn").length;
		  const doctorInfo = doctorIssues.length - doctorErr - doctorWarn;
		  const tiles = state === null ? null : (0, import_react.createElement)(
		    "div",
		    { className: "tk-tiles" },
		    tile("pending", String(state.pending.length), t("tilePending"), "var(--tk-a)", "", t("pendingDirHint")),
		    tile("archived", String(archivedCount), t("tileArchived"), "var(--tk-ok)", "", t("archivedDirHint")),
		    coverage !== null ? tile("coverage", coverage, t("tileCoverage"), "var(--tk-ok)", "ok", t("coverageBadgeTitle")) : null,
		    envelopeChars !== null ? tile("envelope", humanChars(envelopeChars), t("tileEnvelope"), "var(--tk-a2)", "", t("envelopeArchivedTitle", { n: envelopeChars })) : null,
		    tile(
		      "rejected",
		      String(rejected),
		      t("tileRejected"),
		      "var(--tk-err)",
		      rejected > 0 ? "err" : "",
		      rejected > 0 ? `${t("rejectionsTitle")}\uFF1B${rejectionTitle(state)}` : t("rejectionsTitle")
		    ),
		    (state.pendingDuplicates ?? 0) > 0 ? tile("dup", String(state.pendingDuplicates), t("tileDup"), "var(--tk-warn)", "warn", t("pendingDupTitle")) : null,
		    // 换机同步瓦片（0.2.0）：仅启用时出现——落后数即待办（点设置卡「换机」页处理）
		    state.syncStatus !== void 0 ? (() => {
		      const sy = state.syncStatus;
		      const tone = sy.lastError !== void 0 ? "err" : sy.behind > 0 ? "warn" : "ok";
		      return tile(
		        "sync",
		        sy.behind > 0 ? String(sy.behind) : "\u2713",
		        t("tileSync"),
		        tone === "err" ? "var(--tk-err)" : tone === "warn" ? "var(--tk-warn)" : "var(--tk-ok)",
		        tone,
		        sy.lastError !== void 0 ? `${t("syncLastError")}\uFF1A${sy.lastError}` : t("tileSyncTitle")
		      );
		    })() : null,
		    // 上下文体检瓦片（0.26 集成接线 §5.3）：state.contextHealth 在场才出（有座位的
		    // 轮询才带）——比率取整百分比，unknown 如实「—」；语义色 warn 黄 / critical 红；
		    // 悬浮给探针依据（basis）+ 触发器 + 建议动作，与工具侧文案同一出处不另编
		    doctorIssues.length > 0 ? (() => {
		      const tone = doctorErr > 0 ? "err" : doctorWarn > 0 ? "warn" : "ok";
		      return tile(
		        "doctor",
		        String(doctorIssues.length),
		        t("doctorTile"),
		        tone === "err" ? "var(--tk-err)" : tone === "warn" ? "var(--tk-warn)" : "var(--tk-ok)",
		        tone,
		        t("doctorTileTitle", { n: doctorIssues.length, e: doctorErr, w: doctorWarn, i: doctorInfo })
		      );
		    })() : null,
		    ctxHealth !== null ? (() => {
		      const pct = ctxHealth.ratio !== void 0 ? `${Math.round(ctxHealth.ratio * 100)}%` : void 0;
		      const value = ctxHealth.level === "unknown" ? "\u2014" : pct !== void 0 ? pct : ctxHealth.level === "ok" ? "\u2713" : "\u2014";
		      const tone = ctxHealth.level === "critical" ? "err" : ctxHealth.level === "warn" ? "warn" : ctxHealth.level === "ok" ? "ok" : "";
		      const color = tone === "err" ? "var(--tk-err)" : tone === "warn" ? "var(--tk-warn)" : tone === "ok" ? "var(--tk-ok)" : "var(--tk-a2)";
		      const title = `${ctxHealth.basis}${ctxHealth.triggers.length > 0 ? `\uFF1B${ctxHealth.triggers.join("\uFF1B")}` : ""}${ctxHealth.action !== null ? `\uFF1B${t(ctxHealth.action === "lifeboat" ? "contextActionLifeboat" : "contextActionDeposit")}` : ""}`;
		      return tile("context", value, t("tileContext"), color, tone, title);
		    })() : null
		  );
		  const inboxActions = [
		    state !== null ? (0, import_react.createElement)("input", {
		      key: "filter",
		      ref: filterRef,
		      className: "bt-filter",
		      type: "search",
		      value: query,
		      placeholder: t("filterPlaceholder"),
		      "aria-label": t("filterAria"),
		      // 快捷键写进 title（可发现性，§7 DON'T「为极简砍可发现性」）
		      title: `${t("filterAria")} \xB7 ${t("filterShortcut")}`,
		      onChange: (e) => {
		        setQuery(e.target.value);
		      },
		      // 有字时 Escape 先清空并截断（各浏览器一致，不靠 Chrome 的 search 原生清空）；
		      // 清空后再按 Escape 才冒泡到浮层壳去关闭（DESIGN.md §5 模态契约）
		      onKeyDown: (e) => {
		        if (e.key === "Escape" && query !== "") {
		          e.preventDefault();
		          e.stopPropagation();
		          setQuery("");
		        }
		      }
		    }) : null,
		    // 🛟 救生艇：只挂有 sessionId 座位的工作台（composer 浮层）——设置卡/老宿主内嵌无座位，
		    // 救生艇要的就是「当前会话」，没有座位即没有语义，整钮不渲染
		    sessionId !== void 0 && sessionId !== "" ? (0, import_react.createElement)("button", {
		      key: "lifeboat",
		      className: "bt-btn",
		      type: "button",
		      disabled: lifeboatBusy || previewBusy,
		      onClick: openLifeboatPreview,
		      title: t("lifeboatTitle")
		    }, lifeboatBusy || previewBusy ? t("lifeboatBusy") : t("lifeboatBtn")) : null,
		    (0, import_react.createElement)("button", {
		      key: "clear",
		      className: `bt-btn bt-btn-danger${confirmClear ? " bt-btn-confirm" : ""}`,
		      disabled: clearBusy || takeBusyId !== null || archivedCount === 0,
		      onClick: clear,
		      title: t("clearArchivedTitle")
		    }, confirmClear ? t("clearConfirm", { n: archivedCount }) : t("clearArchived")),
		    state !== null ? (0, import_react.createElement)(
		      "div",
		      { key: "export", className: "bt-export-wrap" },
		      (0, import_react.createElement)("button", {
		        className: "bt-btn",
		        disabled: state.pending.length === 0,
		        "aria-haspopup": "menu",
		        "aria-expanded": exportMenu,
		        onClick: () => setExportMenu((v) => !v),
		        title: t("exportMenuAria")
		      }, t("exportMenu")),
		      exportMenu ? (0, import_react.createElement)("div", {
		        className: "bt-export-mask",
		        onClick: () => setExportMenu(false)
		      }) : null,
		      exportMenu ? (0, import_react.createElement)(
		        "div",
		        { className: "bt-export-menu", role: "menu" },
		        (0, import_react.createElement)("button", {
		          className: "bt-export-item",
		          role: "menuitem",
		          disabled: state.pending.length === 0,
		          onClick: () => {
		            setExportMenu(false);
		            exportAll();
		          },
		          title: t("exportAllTitle")
		        }, t("exportAll")),
		        (0, import_react.createElement)("button", {
		          className: "bt-export-item",
		          role: "menuitem",
		          onClick: () => {
		            setExportMenu(false);
		            exportHtmlReport();
		          },
		          title: t("exportHtmlTitle")
		        }, t("exportHtml"))
		      ) : null
		    ) : null
		  ];
		  const inboxBody = [
		    // 0.27 功能4：接力条双向跳转（父子互跳）；ledger 缺席的老宿主组件自身零渲染
		    (0, import_react.createElement)(RelayJumpBar, { t, ledger: relayLedger, onJump: jumpToCard }),
		    // 0.27 功能2：取件首屏锚点（值级保真，按需展开；无锚点不渲染）
		    anchors !== null && Object.keys(anchors).length > 0 ? (0, import_react.createElement)(
		      "div",
		      { key: "anchor-strip", "data-bt-anchor-strip": "1" },
		      ...Object.entries(anchors).map(
		        ([id, a]) => (0, import_react.createElement)(
		          "div",
		          { key: `anchor-${id}` },
		          (0, import_react.createElement)("div", { className: "bt-sub" }, `${t("anchorCard")}\uFF1A${id}`),
		          (0, import_react.createElement)(AnchorBlock, { anchor: a, t })
		        )
		      )
		    ) : null,
		    tiles,
		    state !== null ? (0, import_react.createElement)(PendingList, {
		      rows: state.pending,
		      query,
		      home: state.home,
		      t,
		      lang,
		      onExport: exportOne,
		      onChainFilter: (id) => {
		        setQuery(id);
		      },
		      onTakeInbox: takeInbox,
		      takeBusyId,
		      onDismiss: dismiss,
		      dismissBusyId,
		      pins: state.pins ?? [],
		      onPin: pin,
		      onUnpin: unpin,
		      // 键盘语法（0.27 功能10）：光标 id 下传（选中环 + 取件钮 ↵ 提示），可见行序上报
		      cursorId: view === "inbox" ? cardCursor : null,
		      onVisibleRows,
		      pinBusyId,
		      includeBody,
		      onToggleIncludeBody: () => setIncludeBody((v) => !v),
		      bodyHits,
		      bodyBusy,
		      bodyErr,
		      // 本机机器名（0.26 第三波接线）：收件箱点名三桶分组的判定源（老 host 缺省 → 不分组）
		      machineName: state.machineName
		    }) : (0, import_react.createElement)(
		      "div",
		      { style: { display: "grid", gap: 8, padding: "4px 0" } },
		      (0, import_react.createElement)("div", { className: "bt-skeleton", style: { width: "100%" } }),
		      (0, import_react.createElement)("div", { className: "bt-skeleton", style: { width: "70%" } }),
		      (0, import_react.createElement)("div", { className: "bt-skeleton", style: { width: "45%" } })
		    ),
		    // 卡链历史（接力账本的可见面）：懒加载 archived/ 回查，空态诚实；0.26 triage 接线
		    // 增「恢复」动作（归档卡的逆操作出口）
		    (0, import_react.createElement)(InboxHistory, { t, lang, archivedCount, onRestore: restoreArchived, restoreBusyId, onJump: jumpToCard }),
		    // 接力总账（0.26 第三波接线）：懒加载 GET state?ledger=1 三源翻账——链/僵尸/闭集计数
		    (0, import_react.createElement)(RelayLedgerBlock, { t, lang, onJump: jumpToCard }),
		    // 团队与设备签收（0.3-S1 接线）：懒加载 v3/team + v3/devices 真实台账——worker 状态卡
		    // 与设备签收四分组只读呈现（不造编排内核、不做推送网关、无任何写侧动作）
		    (0, import_react.createElement)(TeamDeviceBlock, { t, lang }),
		    // 总线体检明细（0.26 doctor 接线）：有发现才渲染，issues 按严重度分级展示
		    doctor !== void 0 && doctorIssues.length > 0 ? (0, import_react.createElement)(DoctorBlock, { doctor, t }) : null
		  ];
		  return (0, import_react.createElement)(
		    "div",
		    {
		      className: `bt-panel${bounded === true ? " bt-bounded" : ""}`,
		      style: themeVars(true),
		      ref: rootRef,
		      onKeyDown: onRootKeyDown,
		      // 鼠标点击即退出键盘光标模式（0.27 功能10）：光标是键盘流的状态，回到鼠标即清
		      onClick: () => {
		        setCardCursor(null);
		      }
		    },
		    (0, import_react.createElement)("style", null, CSS),
		    // 右侧栏挂载时的 slim 头卡：标识 + 手动刷新（设置卡内嵌时头卡由 Panel 提供）
		    chrome ? (0, import_react.createElement)(
		      "div",
		      { className: "bt-card" },
		      (0, import_react.createElement)(
		        "div",
		        { className: "bt-head" },
		        (0, import_react.createElement)("span", { className: "bt-logo", dangerouslySetInnerHTML: { __html: ICON_SVG } }),
		        (0, import_react.createElement)("span", { className: "bt-title-sec" }, t("sidebarTabTitle")),
		        (0, import_react.createElement)("span", { className: "bt-spacer" }),
		        (0, import_react.createElement)("button", { className: "bt-btn", onClick: reload }, t("refresh"))
		      )
		    ) : null,
		    // 工作台本体：左导航轨 148px + 右侧全宽视图（DESIGN.md §5，两栏拼盘废除）
		    (0, import_react.createElement)(
		      "div",
		      { className: "tk-body" },
		      (0, import_react.createElement)(
		        "nav",
		        { className: "tk-rail", "aria-label": t("navAria"), ref: railRef, onKeyDown: onRailKeyDown },
		        (0, import_react.createElement)(
		          "div",
		          { className: "tk-brand" },
		          (0, import_react.createElement)("span", { className: "tk-brand-logo", "aria-hidden": true, dangerouslySetInnerHTML: { __html: ICON_SVG } }),
		          (0, import_react.createElement)("b", null, t("sidebarTabTitle"))
		        ),
		        ...navItems.map(navButton),
		        (0, import_react.createElement)(
		          "div",
		          { className: "tk-rail-foot" },
		          (0, import_react.createElement)(
		            "button",
		            {
		              className: "tk-navitem",
		              type: "button",
		              "data-view": "guide",
		              "aria-pressed": view === "guide",
		              onClick: () => setView("guide"),
		              title: t("helpTitle")
		            },
		            (0, import_react.createElement)("span", { className: "tk-ic", "aria-hidden": true, dangerouslySetInnerHTML: { __html: HELP_SVG } }),
		            (0, import_react.createElement)("span", { className: "tk-navlabel" }, t("navGuide")),
		            (0, import_react.createElement)("span", { className: "tk-navkey", "aria-hidden": true }, "G ?")
		          ),
		          (0, import_react.createElement)("div", { className: "tk-ver", title: t("versionTitle") }, `dsh-takeover ${PANEL_VERSION}`)
		        )
		      ),
		      (0, import_react.createElement)(
		        "div",
		        { className: "tk-main" },
		        section2("inbox", t("inboxTitle"), t("viewInboxSub", { n: state?.pending.length ?? "\u2026" }), inboxActions, inboxBody),
		        // 浏览窗格 bare+active 自动前置会话最多的可用家（内容默认可见，空态从此不存在）
		        section2("browse", t("browserTitle"), t("browserHint"), [], [
		          (0, import_react.createElement)(ForeignBrowser, { state, t, lang, onError: (msg) => setError(msg), onNotice: showNotice, navigate, bare: true, active: view === "browse", registerTakeoverCommand })
		        ]),
		        section2("send", t("sendTitle"), sessionId !== void 0 && sessionId !== "" ? t("sendHint") : t("sendHintCopy"), [], [
		          (0, import_react.createElement)(SendCard, { sessionId, t, lang, onNotice: showNotice, bare: true })
		        ]),
		        section2("memory", t("memoryTitle"), t("viewMemorySub"), [], [
		          (0, import_react.createElement)(MemoryCard, { t, lang, onError: (msg) => setError(msg), onNotice: showNotice, onPushed: reload, bare: true, defaultOpen: true, active: view === "memory" })
		        ]),
		        // 上手指南：轨底按钮唤出的第五视图（无状态，按需渲染；展开体不嵌卡片底色，见 .tk-view-guide）
		        view === "guide" ? section2("guide", t("helpTitle"), t("popoverSubtitle"), [], [(0, import_react.createElement)(HelpCard, { t })]) : null
		      )
		    ),
		    // 0.27 功能9：命令面板（Ctrl/⌘+K 前门）——mask 点击即关；条目 role=option +
		    // aria-selected 供断言与读屏，动作与按钮共用同一 handler
		    paletteOpen ? (0, import_react.createElement)(
		      "div",
		      { key: "palette" },
		      (0, import_react.createElement)("div", { className: "tk-palette-mask", "data-bt-palette-mask": "1", onClick: closePalette }),
		      (0, import_react.createElement)(
		        "div",
		        { className: "tk-palette", role: "dialog", "aria-modal": true, "aria-label": t("paletteTitle"), "data-bt-palette": "1" },
		        (0, import_react.createElement)("input", {
		          ref: paletteInputRef,
		          className: "tk-palette-input",
		          type: "text",
		          value: paletteQuery,
		          placeholder: t("palettePlaceholder"),
		          "aria-label": t("paletteTitle"),
		          onChange: (e) => {
		            setPaletteQuery(e.target.value);
		            setPaletteIndex(0);
		          }
		        }),
		        filteredCommands.length > 0 ? (0, import_react.createElement)(
		          "div",
		          { className: "tk-palette-list", role: "listbox", "aria-label": t("paletteTitle") },
		          ...filteredCommands.map((c, i) => (0, import_react.createElement)(
		            "button",
		            {
		              key: c.id,
		              type: "button",
		              className: "tk-palette-item",
		              role: "option",
		              "aria-selected": i === paletteIndexSafe,
		              onClick: () => {
		                runPaletteCommand(c);
		              }
		            },
		            (0, import_react.createElement)("span", null, c.label),
		            (0, import_react.createElement)("span", { className: "tk-palette-key" }, c.hint)
		          ))
		        ) : (0, import_react.createElement)("div", { className: "tk-palette-empty" }, t("paletteEmpty"))
		      )
		    ) : null,
		    // 0.27 功能1：交接预览-确认模态。取消只关壳不动状态；确认才把六段落 pending
		    preview !== null ? (0, import_react.createElement)("div", { className: "bt-hp-mask", "data-bt-preview-mask": "1", onClick: () => setPreview(null) }) : null,
		    preview !== null ? (0, import_react.createElement)(
		      "div",
		      {
		        className: "bt-card bt-hp",
		        role: "dialog",
		        "aria-modal": true,
		        "aria-label": t("previewTitle"),
		        "data-bt-preview-dialog": "1",
		        style: { ...themeVars(true), margin: "16px", maxWidth: 720, maxHeight: "86vh", overflow: "auto" }
		      },
		      (0, import_react.createElement)(
		        "div",
		        { className: "bt-head" },
		        (0, import_react.createElement)("b", null, t("previewTitle")),
		        (0, import_react.createElement)("button", { className: "bt-btn bt-btn-xs", type: "button", "data-bt-preview-close": "1", onClick: () => setPreview(null) }, t("closeBtn"))
		      ),
		      (0, import_react.createElement)(HandoffPreview, {
		        t,
		        preview,
		        busy: lifeboatBusy || depositBusy || previewBusy,
		        onCancel: () => setPreview(null),
		        onConfirm: confirmPreview
		      })
		    ) : null
		  );
		}
		var RING_POLL_MS = 3e4;
		function OccupancyRing({ t, lang, sessionId, onOpenWith }) {
		  void lang;
		  const [health, setHealth] = (0, import_react.useState)(null);
		  (0, import_react.useEffect)(() => {
		    let alive = true;
		    const poll = () => {
		      void getJson(`/dsh-takeover/state?sessionId=${encodeURIComponent(sessionId)}`).then((s) => {
		        if (alive) setHealth(contextHealthOf(s));
		      }).catch(() => {
		        if (alive) setHealth(null);
		      });
		    };
		    poll();
		    const timer = window.setInterval(poll, RING_POLL_MS);
		    return () => {
		      alive = false;
		      window.clearInterval(timer);
		    };
		  }, [sessionId]);
		  if (health === null || health.ratio === void 0 || health.level === "unknown") return null;
		  const pct = ringArcPct(health.ratio);
		  const tone = ringToneOf(health.ratio);
		  const stroke = tone === "critical" ? "var(--tk-err)" : tone === "warn" ? "var(--tk-warn)" : "var(--tk-dim)";
		  const radius = 11;
		  const circ = 2 * Math.PI * radius;
		  const pctText = String(Math.round(health.ratio * 100));
		  return (0, import_react.createElement)(
		    "button",
		    {
		      className: "tk-orb",
		      "data-ring-tone": tone,
		      // 壳与面板 <style> 作用域之外：--tk-* token 就地展开（同一份 TK_TOKENS，不另写色值）
		      style: { ...TK_TOKENS },
		      onClick: () => {
		        onOpenWith(health.action ?? (tone === "critical" ? "lifeboat" : "deposit"));
		      },
		      title: t("orbTitle", { n: pctText }),
		      "aria-label": t("orbTitle", { n: pctText })
		    },
		    (0, import_react.createElement)(
		      "svg",
		      { width: 28, height: 28, viewBox: "0 0 28 28", "aria-hidden": true },
		      (0, import_react.createElement)("circle", { cx: 14, cy: 14, r: radius, fill: "none", strokeWidth: 3, style: { stroke: "var(--tk-line-2)" } }),
		      (0, import_react.createElement)("circle", {
		        cx: 14,
		        cy: 14,
		        r: radius,
		        fill: "none",
		        strokeWidth: 3,
		        strokeDasharray: `${(circ * pct).toFixed(2)} ${circ.toFixed(2)}`,
		        strokeLinecap: "round",
		        transform: "rotate(-90 14 14)",
		        style: { stroke, transition: "stroke-dasharray .3s cubic-bezier(.4,0,.2,1), stroke .3s cubic-bezier(.4,0,.2,1)" }
		      })
		    )
		  );
		}
		function ComposerChip({ t, locale, navigate, sessionId }) {
		  useLocaleSync(locale);
		  const [open, setOpen] = (0, import_react.useState)(false);
		  const [armAction, setArmAction] = (0, import_react.useState)(null);
		  const closeChip = () => {
		    setOpen(false);
		    setArmAction(null);
		  };
		  const chipRef = (0, import_react.useRef)(null);
		  const dialogRef = (0, import_react.useRef)(null);
		  const [pos, setPos] = (0, import_react.useState)(null);
		  const measure = () => {
		    if (typeof window === "undefined" || typeof window.innerHeight !== "number") return;
		    const vw = window.innerWidth;
		    const vh = window.innerHeight;
		    const width = vw >= 1600 ? Math.min(1180, vw - 48) : vw >= 1200 ? Math.min(1040, vw - 48) : Math.max(360, Math.min(720, vw - 16));
		    setPos({ width, maxH: Math.max(240, vh - 32) });
		  };
		  (0, import_react.useEffect)(() => {
		    if (!open) return;
		    const onRe = () => {
		      measure();
		    };
		    window.addEventListener("resize", onRe);
		    return () => {
		      window.removeEventListener("resize", onRe);
		    };
		  }, [open]);
		  (0, import_react.useEffect)(() => {
		    if (!open) return;
		    const dlg = dialogRef.current;
		    if (dlg === null) return;
		    const focusables = () => [...dlg.querySelectorAll("a[href], button, input, select, textarea, [tabindex]")].filter((el) => !el.disabled && el.getAttribute("tabindex") !== "-1" && el.closest("[hidden]") === null);
		    const t0 = window.setTimeout(() => {
		      const first = dlg.querySelector('.tk-navitem[aria-pressed="true"]') ?? dlg.querySelector(".tk-close");
		      first?.focus();
		    }, 0);
		    const onKey = (e) => {
		      if (e.key === "Escape") {
		        if (e.defaultPrevented) return;
		        e.preventDefault();
		        closeChip();
		        return;
		      }
		      if (e.key !== "Tab") return;
		      const list = focusables();
		      if (list.length === 0) return;
		      const first = list[0];
		      const last = list[list.length - 1];
		      const active = document.activeElement;
		      const inside = active !== null && dlg.contains(active);
		      if (e.shiftKey) {
		        if (!inside || active === first) {
		          e.preventDefault();
		          last.focus();
		        }
		      } else if (!inside || active === last) {
		        e.preventDefault();
		        first.focus();
		      }
		    };
		    document.addEventListener("keydown", onKey);
		    return () => {
		      window.clearTimeout(t0);
		      document.removeEventListener("keydown", onKey);
		      chipRef.current?.focus();
		    };
		  }, [open]);
		  return (0, import_react.createElement)(
		    "div",
		    { style: { position: "relative", display: "inline-flex", alignItems: "center", gap: 6 } },
		    // ghost 样式对齐宿主 composer 原生控件（无边框/次级标签色/悬停浅底），
		    // 颜色直接吃宿主 dsw alias 变量；<style> 就地注入——chip 挂载点在
		    // WorkspaceBody 之外，收起态没有面板的 style 块可用
		    (0, import_react.createElement)("style", null, '.bt-chip{display:inline-flex;align-items:center;gap:5px;background:transparent;color:var(--dsw-alias-label-secondary,inherit);border:none;cursor:pointer;font-size:13px;font-family:inherit;padding:5px 8px;border-radius:8px;transition:background-color .1s;line-height:1}.bt-chip:hover,.bt-chip[data-open="true"]{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.14))}.bt-chip svg{width:13px;height:13px;display:block}.tk-orb{width:28px;height:28px;border:0;padding:0;background:transparent;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;flex:none}.tk-orb:hover{background:var(--tk-a-soft)}.tk-orb svg{display:block}'),
		    // 占用环（0.27 功能11）：无座位不挂载；有座位时 30s 轻量轮询 /state?sessionId=
		    sessionId !== void 0 && sessionId !== "" ? (0, import_react.createElement)(OccupancyRing, {
		      t,
		      lang: langOf2(locale),
		      sessionId,
		      onOpenWith: (action) => {
		        setArmAction(action);
		        measure();
		        setOpen(true);
		      }
		    }) : null,
		    (0, import_react.createElement)(
		      "button",
		      {
		        className: "bt-chip",
		        "data-open": String(open),
		        ref: chipRef,
		        onClick: () => {
		          if (!open) {
		            setArmAction(null);
		            measure();
		          }
		          setOpen((v) => !v);
		        },
		        title: t("sidebarTabDesc")
		      },
		      (0, import_react.createElement)("span", {
		        style: { width: 13, height: 13, display: "inline-block", opacity: 0.9 },
		        dangerouslySetInnerHTML: { __html: ICON_SVG }
		      }),
		      t("sidebarTabTitle")
		    ),
		    open ? (0, import_react.createElement)("div", {
		      style: { position: "fixed", inset: 0, zIndex: 9998, background: "rgba(0,0,0,.32)" },
		      onClick: closeChip
		    }) : null,
		    open ? (0, import_react.createElement)(
		      "div",
		      {
		        ref: dialogRef,
		        role: "dialog",
		        "aria-modal": true,
		        "aria-label": t("popoverTitle"),
		        style: {
		          // DESIGN.md §2/§6 token 行内展开：壳在 .bt-panel 的 <style> 作用域之外，
		          // var(--tk-*) 要在这一层可解析（同一份 TK_TOKENS，不另写色值）
		          ...TK_TOKENS,
		          position: "fixed",
		          zIndex: 9999,
		          boxSizing: "border-box",
		          // maxHeight 必须含 padding+border，否则矮窗仍溢出视口（实测 583>568）
		          // 视口居中模态（inset:0 + margin:auto + fit-content：双轴居中，maxHeight
		          // 受尊重且与宿主滚动完全解耦——不再锚定 chip 位置）
		          inset: 0,
		          margin: "auto",
		          height: "fit-content",
		          // 整体不滚（overflow hidden）：滚动责任下沉到 .bt-bounded/.tk-scroll——
		          // 导航轨与视图头常驻，视图体内滚
		          display: "flex",
		          flexDirection: "column",
		          overflow: "hidden",
		          ...pos !== null ? { width: pos.width, maxHeight: pos.maxH } : { width: "min(1040px, calc(100vw - 16px))", maxHeight: "70vh" },
		          // 壳 = canvas 近黑画布 + 顶部品牌径向辉光（§2）；line 描边；唯一投影（§6）
		          background: "var(--tk-canvas-bg)",
		          color: "var(--tk-text)",
		          border: "1px solid var(--tk-line)",
		          borderRadius: 16,
		          boxShadow: "var(--tk-shadow), inset 0 1px 0 rgba(255,255,255,.05)",
		          padding: 0
		        }
		      },
		      // 顶边 3px 品牌渐变条（模态身份标识，保留）
		      (0, import_react.createElement)("div", { "aria-hidden": true, style: { height: 3, flex: "none", background: "var(--tk-edge-grad)", opacity: 0.9 } }),
		      // dialog 可及名的可见落点：壳内可见文字只剩导航轨「接力」，完整标题走读屏专用节点
		      (0, import_react.createElement)("h2", { className: "tk-sr" }, t("popoverTitle")),
		      (0, import_react.createElement)("button", {
		        className: "tk-close",
		        type: "button",
		        onClick: closeChip,
		        "aria-label": "close",
		        title: t("closeBtn")
		      }, "\u2715"),
		      (0, import_react.createElement)(PanelBoundary, {
		        t,
		        // 这层包装是壳与 bt-bounded 之间的 flex 中继：不给 flex:1/minHeight:0 的话
		        // 默认 min-height:auto 挡住收缩链，bt-bounded 撑到内容高，视图体内滚失效（真机实测）
		        children: (0, import_react.createElement)(
		          "div",
		          { style: { display: "flex", flexDirection: "column", flex: "1 1 auto", minHeight: 0, overflow: "hidden" } },
		          (0, import_react.createElement)(WorkspaceBody, { t, locale, navigate, chrome: false, sessionId, bounded: true, armAction })
		        )
		      })
		    ) : null
		  );
		}
		function EnvPane({ t, backups, reload, setError, autoSnapshot }) {
		  const [pass, setPass] = (0, import_react.useState)("");
		  const [busy, setBusy] = (0, import_react.useState)("");
		  const [notice, setNotice] = (0, import_react.useState)(null);
		  const [dry, setDry] = (0, import_react.useState)(null);
		  const act = (action, extra) => {
		    setBusy(action);
		    void post(
		      "/dsh-takeover/env-backup",
		      { action, passphrase: pass, ...extra }
		    ).then((r) => {
		      if (!r.ok) {
		        setError(r.error ?? t("syncLastError"));
		        return;
		      }
		      setError(null);
		      if (action === "dry" && typeof r.creates === "number") {
		        setDry({ file: String(extra?.["file"] ?? ""), creates: r.creates, overwrites: r.overwrites ?? 0, same: r.same ?? 0 });
		        setNotice(r.detail ?? null);
		      } else {
		        if (action === "apply" || action === "rollback" || action === "create") setDry(null);
		        setNotice(r.detail ?? null);
		      }
		      reload();
		    }).catch((e) => {
		      setError(e instanceof Error ? e.message : String(e));
		    }).finally(() => {
		      setBusy("");
		    });
		  };
		  return (0, import_react.createElement)(
		    "div",
		    { className: "tk-sem" },
		    (0, import_react.createElement)("p", null, t("envLead")),
		    (0, import_react.createElement)(
		      "div",
		      { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } },
		      (0, import_react.createElement)("input", {
		        className: "bt-filter",
		        type: "password",
		        value: pass,
		        placeholder: t("envPassPlaceholder"),
		        "aria-label": t("envPassLabel"),
		        onChange: (e) => {
		          setPass(e.target.value);
		        },
		        style: { flex: "1 1 260px" }
		      }),
		      (0, import_react.createElement)("button", {
		        className: "bt-btn bt-btn-primary",
		        type: "button",
		        disabled: busy !== "" || pass.length < 8,
		        title: pass.length < 8 ? t("envPassPlaceholder") : void 0,
		        onClick: () => {
		          setNotice(null);
		          setDry(null);
		          act("create");
		        }
		      }, busy !== "" ? t("envBusy") : t("envBackupNow"))
		    ),
		    notice !== null ? (0, import_react.createElement)("div", { className: "bt-banner", style: { marginTop: 8 } }, notice) : null,
		    // 升级保险快照旁证（0.26 snapshot 接线）：启动触发器最近一次结果（created/same/skipped
		    // 三态如实转述；detail 是 host 半组装的中文事实文本，外壳词走词典）
		    autoSnapshot !== void 0 && autoSnapshot !== null && typeof autoSnapshot === "object" ? (0, import_react.createElement)(
		      "p",
		      { className: "bt-sub", title: t("autoSnapshotTitle"), style: { marginTop: 8 } },
		      t("autoSnapshotLine", { detail: typeof autoSnapshot.detail === "string" ? autoSnapshot.detail : "" })
		    ) : null,
		    (0, import_react.createElement)("div", { className: "tk-pane-lead", style: { marginTop: 10 } }, t("envBackupsTitle")),
		    backups.length === 0 ? (0, import_react.createElement)("p", { className: "bt-sub" }, t("envNoBackups")) : backups.map((b) => (0, import_react.createElement)(
		      "div",
		      { key: b.file, style: { display: "flex", gap: 8, alignItems: "center", padding: "3px 0", flexWrap: "wrap" } },
		      (0, import_react.createElement)(
		        "span",
		        { style: { flex: "1 1 220px", fontVariantNumeric: "tabular-nums" } },
		        `${b.at} \xB7 ${t("envSize", { n: (b.bytes / 1024 / 1024).toFixed(1) })}`
		      ),
		      dry !== null && dry.file === b.file ? (0, import_react.createElement)("span", { className: "bt-sub" }, t("envDrySummary", { n1: dry.creates, n2: dry.overwrites, n3: dry.same })) : null,
		      dry !== null && dry.file === b.file ? (0, import_react.createElement)("button", { className: "bt-btn bt-btn-danger bt-btn-confirm", type: "button", disabled: busy !== "", onClick: () => {
		        setNotice(null);
		        act("apply", { file: b.file, confirm: true });
		      } }, busy === "apply" ? t("envBusy") : t("envApply")) : (0, import_react.createElement)("button", { className: "bt-btn", type: "button", disabled: busy !== "" || pass.length < 8, onClick: () => {
		        setNotice(null);
		        setDry(null);
		        act("dry", { file: b.file });
		      } }, busy === "dry" ? t("envBusy") : t("envDry")),
		      dry !== null && dry.file === b.file ? (0, import_react.createElement)("button", { className: "bt-btn", type: "button", disabled: busy !== "", onClick: () => setDry(null) }, t("envCancel")) : null
		    )),
		    (0, import_react.createElement)("p", { className: "bt-sub", style: { marginTop: 8 } }, t("envScopeNote"))
		  );
		}
		function SyncCard({ t, status, setState, setError, generationRef }) {
		  const [url, setUrl] = (0, import_react.useState)("");
		  const [busy, setBusy] = (0, import_react.useState)("");
		  const [notice, setNotice] = (0, import_react.useState)(null);
		  const act = (action) => {
		    setBusy(action);
		    const gen = ++generationRef.current;
		    void post("/dsh-takeover/sync", { action, url: url.trim() }).then((r) => {
		      if (gen !== generationRef.current) return;
		      setState(r.state);
		      if (r.ok) {
		        setNotice(r.detail ?? t("syncStateUpToDate"));
		        setError(null);
		      } else {
		        setNotice(null);
		        setError(r.error ?? t("syncLastError"));
		      }
		    }).catch((e) => {
		      if (gen !== generationRef.current) return;
		      setNotice(null);
		      setError(e instanceof Error ? e.message : String(e));
		    }).finally(() => {
		      setBusy("");
		    });
		  };
		  const stateLine = [];
		  if (status !== void 0) {
		    if (status.behind > 0) stateLine.push(t("syncStateBehind", { n: status.behind }));
		    if (status.ahead > 0) stateLine.push(t("syncStateAhead", { n: status.ahead }));
		    if (status.dirtyFiles > 0) stateLine.push(t("syncStateDirty", { n: status.dirtyFiles }));
		    if (stateLine.length === 0 && status.lastError === void 0) stateLine.push(t("syncStateUpToDate"));
		    if (status.lastError !== void 0) stateLine.push(`${t("syncLastError")}\uFF1A${status.lastError}`);
		    if (status.lastSyncAt !== void 0) stateLine.push(t("syncLastSync", { at: status.lastSyncAt.slice(0, 16).replace("T", " ") }));
		  }
		  return (0, import_react.createElement)(
		    "div",
		    { className: "tk-sem" },
		    (0, import_react.createElement)("p", null, t("syncLead")),
		    status === void 0 ? (0, import_react.createElement)("p", { className: "bt-sub" }, t("syncNotConfigured")) : (0, import_react.createElement)(
		      "div",
		      { className: "tk-tiles", style: { margin: "8px 0" } },
		      (0, import_react.createElement)(
		        "div",
		        { className: "tk-tile tk-tile-ok", style: { "--tk-tc": "var(--tk-a)" } },
		        (0, import_react.createElement)("span", { className: "tk-tile-lab" }, t("syncRemoteNow", { remote: status.remote }))
		      ),
		      ...stateLine.map((s, i) => (0, import_react.createElement)("div", { key: i, className: "bt-sub", style: { margin: "2px 0" } }, s))
		    ),
		    (0, import_react.createElement)(
		      "div",
		      { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } },
		      (0, import_react.createElement)("input", {
		        className: "bt-filter",
		        type: "text",
		        value: url,
		        placeholder: t("syncRemotePlaceholder"),
		        onChange: (e) => {
		          setUrl(e.target.value);
		        },
		        style: { flex: "1 1 260px" },
		        "aria-label": t("syncRemoteLabel")
		      }),
		      status === void 0 ? (0, import_react.createElement)("button", { className: "bt-btn bt-btn-primary", type: "button", disabled: busy !== "" || url.trim() === "", onClick: () => act("setup") }, busy === "setup" ? t("syncBusy") : t("syncEnable")) : (0, import_react.createElement)("button", { className: "bt-btn", type: "button", disabled: busy !== "" || url.trim() === "", onClick: () => act("setup") }, busy === "setup" ? t("syncBusy") : t("syncUpdate")),
		      status !== void 0 ? (0, import_react.createElement)("button", { className: "bt-btn bt-btn-primary", type: "button", disabled: busy !== "", onClick: () => {
		        setNotice(null);
		        act("now");
		      } }, busy === "now" ? t("syncBusy") : t("syncNowLabel")) : null
		    ),
		    notice !== null ? (0, import_react.createElement)("div", { className: "bt-banner", style: { marginTop: 8 } }, notice) : null,
		    (0, import_react.createElement)("p", { className: "bt-sub", style: { marginTop: 8 } }, t("syncScopeNote"))
		  );
		}
		var SETTINGS_TABS = ["cmds", "matrix", "sem", "sync", "env"];
		function Panel({ t, locale, navigate, slim }) {
		  useLocaleSync(locale);
		  const { state, setState, error, setError, reload, generationRef } = useTakeoverPolling();
		  const [busy, setBusy] = (0, import_react.useState)(null);
		  const [showHelp, setShowHelp] = (0, import_react.useState)(false);
		  const [tab, setTab] = (0, import_react.useState)("cmds");
		  const uid = (0, import_react.useId)();
		  const panelRef = (0, import_react.useRef)(null);
		  const tabsRef = (0, import_react.useRef)(null);
		  const toggle = (name, enabled) => {
		    setBusy(name);
		    const gen = ++generationRef.current;
		    void post("/dsh-takeover/provider", { provider: name, enabled }).then((r) => {
		      if (gen !== generationRef.current) return;
		      setState(r.state);
		      setError(null);
		    }).catch((e) => {
		      if (gen !== generationRef.current) return;
		      setError(e instanceof Error ? e.message : String(e));
		    }).finally(() => {
		      setBusy(null);
		    });
		  };
		  const tabId = (k) => `${uid}tab-${k}`;
		  const paneId = (k) => `${uid}pane-${k}`;
		  const tabLabel = { cmds: t("tabCmds"), matrix: t("tabMatrix"), sem: t("tabSemantics"), sync: t("tabSync"), env: t("tabEnv") };
		  const onTabsKeyDown = (e) => {
		    const i = SETTINGS_TABS.indexOf(tab);
		    const n = SETTINGS_TABS.length;
		    const next = e.key === "ArrowRight" ? SETTINGS_TABS[(i + 1) % n] : e.key === "ArrowLeft" ? SETTINGS_TABS[(i - 1 + n) % n] : e.key === "Home" ? SETTINGS_TABS[0] : e.key === "End" ? SETTINGS_TABS[n - 1] : void 0;
		    if (next === void 0) return;
		    e.preventDefault();
		    setTab(next);
		    tabsRef.current?.querySelector(`[data-tab="${next}"]`)?.focus();
		  };
		  const pane = (k, ...body) => (0, import_react.createElement)("div", {
		    key: k,
		    id: paneId(k),
		    className: `tk-pane${tab === k ? " tk-pane-on" : ""}`,
		    role: "tabpanel",
		    "aria-labelledby": tabId(k),
		    hidden: tab !== k
		  }, ...body);
		  return (0, import_react.createElement)(
		    "div",
		    { className: "bt-panel", ref: panelRef, style: themeVars() },
		    (0, import_react.createElement)("style", null, CSS),
		    // 设置卡本体（DESIGN.md §4 / 原型窗口 2）：自铺近黑画布的指挥台块；--bt-* 行内恒走暗轴
		    // （浅色宿主页里不翻白，同工作台内嵌处理）。头行 = 标识 + 分段器 + [?]/刷新；下接三段页签面板
		    (0, import_react.createElement)(
		      "div",
		      { className: "tk-set", style: themeVars(true) },
		      (0, import_react.createElement)(
		        "div",
		        { className: "tk-set-head" },
		        (0, import_react.createElement)("span", { className: "tk-set-logo", "aria-hidden": true, dangerouslySetInnerHTML: { __html: ICON_SVG } }),
		        (0, import_react.createElement)(
		          "span",
		          { className: "tk-set-text" },
		          (0, import_react.createElement)("div", { className: "tk-set-title" }, t("appTitle")),
		          (0, import_react.createElement)("div", { className: "tk-set-sub", title: t("appSubtitle") }, t("appSubtitle"))
		        ),
		        // 分段器（3px 内距容器 + 7px 圆角页签，选中品牌渐变）：button[role=tab] + aria-selected/aria-controls
		        (0, import_react.createElement)(
		          "div",
		          { className: "tk-tabs", role: "tablist", "aria-label": t("tabsAria"), ref: tabsRef, onKeyDown: onTabsKeyDown },
		          ...SETTINGS_TABS.map((k) => (0, import_react.createElement)("button", {
		            key: k,
		            id: tabId(k),
		            className: "tk-tab",
		            type: "button",
		            role: "tab",
		            "data-tab": k,
		            "aria-selected": tab === k,
		            "aria-controls": paneId(k),
		            tabIndex: tab === k ? 0 : -1,
		            onClick: () => {
		              setTab(k);
		            }
		          }, tabLabel[k]))
		        ),
		        (0, import_react.createElement)(
		          "span",
		          { className: "tk-set-acts" },
		          (0, import_react.createElement)("button", {
		            className: `bt-btn bt-btn-xs${showHelp ? " bt-chip-on" : ""}`,
		            type: "button",
		            // 同浮层 [?]：打开时把帮助卡滚进视口，长页面里否则看不见变化
		            onClick: () => {
		              const next = !showHelp;
		              setShowHelp(next);
		              if (next) {
		                window.setTimeout(() => {
		                  panelRef.current?.querySelector("[data-help-card]")?.scrollIntoView({ block: "start" });
		                }, 0);
		              }
		            },
		            "aria-label": "help",
		            title: t("helpTitle"),
		            style: { minWidth: 26 }
		          }, "?"),
		          (0, import_react.createElement)("button", { className: "bt-btn", type: "button", onClick: reload, disabled: busy !== null }, t("refresh"))
		        )
		      ),
		      error !== null ? (0, import_react.createElement)("div", { className: "bt-banner bt-banner-err" }, error) : null,
		      // 命令速览：数据源不变（/handoff · /inbox · /resume-*），mono 键 + 说明文案
		      pane(
		        "cmds",
		        (0, import_react.createElement)("div", { className: "tk-pane-lead" }, t("cmdBadge")),
		        (0, import_react.createElement)(CommandsGrid, { state, t })
		      ),
		      // 支持矩阵（二十三家读取器）
		      pane(
		        "matrix",
		        state !== null ? (0, import_react.createElement)(ProviderMatrix, { rows: state.providers, busy, onToggle: toggle, t }) : (0, import_react.createElement)("div", { className: "bt-sub" }, t("loading"))
		      ),
		      // 开关语义：开关行为 + 状态 pill 口径（绿支持 / 黄待确认 / 黄不可用）
		      pane(
		        "sem",
		        (0, import_react.createElement)(
		          "div",
		          { className: "tk-sem" },
		          (0, import_react.createElement)("p", null, t("noteBody")),
		          (0, import_react.createElement)("p", null, t("noteBodyPending")),
		          // 0.27 功能12：概念渐进披露——四态/tombstone/T8/三态裁决的二级「为什么这么标」
		          // 收进 details（默认收起）；首屏 DOM 不出现这些术语（守卫断言见 progressive-disclosure
		          // spec），解释口径与 README 逐句一致（词典键注释附 README 对应节）
		          (0, import_react.createElement)(
		            "details",
		            { className: "bt-note", style: { marginTop: 8 } },
		            (0, import_react.createElement)("summary", null, t("semWhyTitle")),
		            (0, import_react.createElement)(
		              "div",
		              { className: "bt-note-body" },
		              (0, import_react.createElement)("p", null, t("semWhyStates")),
		              (0, import_react.createElement)("p", null, t("semWhyVerdict")),
		              (0, import_react.createElement)("p", null, t("semWhyTombstone")),
		              (0, import_react.createElement)("p", null, t("semWhyT8"))
		            )
		          )
		        )
		      ),
		      // 换机（0.2.0）：卡同步状态一目了然 + 仓库地址启用 + 立即同步
		      pane(
		        "sync",
		        (0, import_react.createElement)(SyncCard, { t, status: state?.syncStatus, setState, setError, generationRef })
		      ),
		      // 环境备份（0.2.0 wave2）：全家桶加密备份 + 预演还原 + 回滚；0.26 snapshot 接线附升级保险旁证
		      pane(
		        "env",
		        (0, import_react.createElement)(EnvPane, { t, backups: state?.envBackup?.backups ?? [], reload, setError, autoSnapshot: state?.envBackup?.autoUpgradeSnapshot })
		      )
		    ),
		    // 工作台去留（页签外常驻，不留死入口）：宿主 0.2 右侧栏/composer 挂载时（slim）一行指引指向
		    // 输入框「接力」按钮；老宿主（座位缺席）降级内嵌工作台——收件箱概览在其收件箱视图，行为与旧版一致
		    slim ? (0, import_react.createElement)(
		      "div",
		      { className: "bt-card" },
		      (0, import_react.createElement)("div", { className: "bt-sub" }, t("settingsPointer"))
		    ) : (0, import_react.createElement)(WorkspaceBody, {
		      t,
		      locale,
		      navigate,
		      chrome: false,
		      // 命令面板「打开设置」（0.27 功能9）：内嵌时设置卡就在本卡——回到速览页签并滚到卡头
		      onOpenSettings: () => {
		        setTab("cmds");
		        panelRef.current?.scrollIntoView({ block: "start" });
		      }
		    }),
		    // 新手帮助 / FAQ（头行 [?] 按钮切换，默认隐藏不占行）
		    showHelp ? (0, import_react.createElement)(HelpCard, { t }) : null
		  );
		}
		function apply(ctx) {
		  const slots = ctx.slots;
		  if (slots === null || typeof slots !== "object" || typeof slots.inject !== "function" || typeof slots.register !== "function") {
		    console.warn("[dsh-takeover] \u5BBF\u4E3B\u672A\u63D0\u4F9B\u53EF\u7528\u7684 slots \u670D\u52A1\uFF08\u9700\u8981 @deepseek-ai/dsh-client-ui-renderer\uFF09\uFF0C\u8BBE\u7F6E\u5361\u8DF3\u8FC7\u6302\u8F7D");
		    return;
		  }
		  let chipReady = false;
		  const registerChip = () => {
		    if (chipReady) return;
		    try {
		      const injectSeat = ctx.slots.inject.bind(ctx.slots);
		      const registerSeat = ctx.slots.register.bind(ctx.slots);
		      const sessionIdOf = (arg) => {
		        if (typeof arg === "string" && arg !== "") return arg;
		        if (arg !== null && typeof arg === "object") {
		          const v = arg.sessionId;
		          if (typeof v === "string" && v !== "") return v;
		        }
		        return void 0;
		      };
		      injectSeat("conversation.input.activity", (injectSession) => registerSeat(
		        { name: "conversation.input.activity", id: "dsh-takeover" },
		        (...seatArgs) => {
		          const chipT = makeT(ctx);
		          const sessionId = sessionIdOf(seatArgs[0]) ?? sessionIdOf(injectSession);
		          return (0, import_react.createElement)(ComposerChip, { t: chipT, locale: resolveLocale(ctx), navigate: uiNavigatorOf(ctx), sessionId });
		        }
		      ), "dsh-takeover: takeover composer chip");
		      chipReady = true;
		      globalThis.__tkRegLog?.push(String((/* @__PURE__ */ new Date()).toISOString().slice(11, 19)) + " chip-ok");
		    } catch (e) {
		      const msg = e instanceof Error ? e.stack ?? e.message : String(e);
		      globalThis.__tkRegLog?.push(String((/* @__PURE__ */ new Date()).toISOString().slice(11, 19)) + " chip-fail: " + msg.slice(0, 160));
		      console.warn("[dsh-takeover] takeover chip registration failed; settings card keeps the work zones", e);
		    }
		  };
		  const effectFn = ctx.effect;
		  const registerChipWithRetry = () => {
		    registerChip();
		    if (chipReady) return;
		    let attempts = 1;
		    const timer = globalThis.setInterval?.(() => {
		      if (chipReady) {
		        ;
		        globalThis.clearInterval?.(timer);
		        return;
		      }
		      attempts += 1;
		      registerChip();
		      if (chipReady || attempts >= 24) globalThis.clearInterval?.(timer);
		    }, 5e3);
		    void attempts;
		  };
		  if (typeof effectFn === "function") {
		    effectFn.call(ctx, registerChipWithRetry, "dsh-takeover: takeover chip registration");
		  } else {
		    registerChipWithRetry();
		  }
		  ctx.slots.inject("settings.section", () => ctx.slots.register(
		    {
		      name: "settings.section",
		      id: "dsh-takeover",
		      order: 42,
		      // rc.x 设置渲染器对 label 以函数形态调用取导航文案（对照 agent-preset）——
		      // 字符串形态会在渲染时抛错，整卡静默不渲染
		      label: () => makeT(ctx)("appTitle")
		    },
		    () => {
		      const t = makeT(ctx);
		      return (0, import_react.createElement)(PanelBoundary, {
		        t,
		        children: (0, import_react.createElement)(Panel, { t, locale: resolveLocale(ctx), navigate: uiNavigatorOf(ctx), slim: chipReady })
		      });
		    }
		  ));
		}
		
		return module.exports;
	}
});
