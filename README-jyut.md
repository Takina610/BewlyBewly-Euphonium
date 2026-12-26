# BewlyBewly! Euphonium

[English](README.md) | [官话 - 简体中文](README-cmn_CN.md) | [官話 - 繁體中文](README-cmn_TW.md) | 廣東話

<p align="center" style="margin-bottom: 0px !important;">
<img width="320" alt="BewlyBewly! Euphonium logo" src="./assets/re_logo.png"><br/>
</p>

<p align="center">係咁以執吓你嘅 bilibili 頁面。</p>

<p align="center"><img alt="GitHub Release" src="https://img.shields.io/github/v/release/Takina610/BewlyBewly-Euphonium"> <img alt="GitHub code size in bytes" src="https://img.shields.io/github/languages/code-size/Takina610/BewlyBewly-Euphonium"></p>

## 單撈

- Firefox 系瀏覽器：<https://addons.mozilla.org/zh-CN/firefox/addon/bewlybewly-euphonium/>
- Chromium 系瀏覽器：
  - Edge Add-ons：<https://microsoftedge.microsoft.com/addons/detail/bewlybewly-euphonium/pglklheknnakaimdmdbbbhpdphbdgcaa>

你也可以自己建置，或者喺[發行版頁面](https://github.com/Takina610/BewlyBewly-Euphonium/releases)單撈打包好嘅建置。

### 由原始碼建置

```bash
bun install

bun run build          # Chromium 系瀏覽器 -> extension/
bun run build-firefox  # Firefox 系瀏覽器  -> extension-firefox/
```

### 載入未打包嘅擴充功能

- Chromium 系瀏覽器（Chrome、Edge、Brave 等）：開 `chrome://extensions`，開「開發人員模式」，撳「載入未封裝項目」，揀 `extension` 資料夾。
- Firefox 系瀏覽器：開 `about:debugging#/runtime/this-firefox`，撳「載入臨時附加元件」，揀 `extension-firefox/manifest.json`。

## 介紹

> [!IMPORTANT]
> BewlyBewly! Euphonium 主要着重頁面調整同埋改善，而唔係完善功能同提升效率
>
> 事關考慮到維護嘅效率同埋難度，深色模式淨係會適應常用頁面，一啲冇咁常用嘅頁面唔會適應調整

> [!IMPORTANT]
> BewlyBewly! Euphonium 係 [BewlyBewly! Ave Mujica](https://github.com/VentusUta/BewlyBewly-AveMujica) 嘅一個私人分叉版本，而佢係 [BewlyBewly](https://github.com/BewlyBewly/BewlyBewly) [v0.40.6](https://github.com/BewlyBewly/BewlyBewly/releases/tag/v0.40.6) 嘅一個 fork（分叉），目的係原專案封存之後提供其他更新同埋錯誤修復。

BewlyBewly! Euphonium 係一個用於 bilibili 嘅瀏覽器延伸功能，目的係透過重新設計 bilibili 嘅 UI 令到用戶體驗提升。設計靈感源於 YouTube、Vision OS 同 iOS，從而實現更具視覺吸引力同用戶友好嘅介面。

呢個專案係用咗 [vitesse-webext](https://github.com/antfu/vitesse-webext) 範例進行開發。若果冇咗呢個範例，BewlyBewly 得個吉。

## 貢獻同建置專案

見 [docs/CONTRIBUTING-jyut.md](https://github.com/Takina610/BewlyBewly-Euphonium/blob/main/docs/CONTRIBUTING-jyut.md)

## 鳴謝

- [vitesse-webext](https://github.com/antfu/vitesse-webext)——專案所用嘅範例
- [BewlyBewly! Ave Mujica](https://github.com/VentusUta/BewlyBewly-AveMujica)——本專案所基於嘅分叉
- [UserScripts/bilibiliHome](https://github.com/indefined/UserScripts/tree/master/bilibiliHome)、[bilibili-app-recommend](https://github.com/magicdawn/bilibili-app-recommend)——參考取得 access key 之方法
- [Bilibili-Evolved](https://github.com/the1812/Bilibili-Evolved)——部分功能嘅實現
- [bilibili-ambilight](https://github.com/iceorange-dev/bilibili-ambilight)——影片頁氛圍光效果嘅來源
- [Ambient light for YouTube™](https://github.com/WesselKroos/youtube-ambilight)——bilibili-ambilight 改編自嘅原項目
- [bilibili-API-collect](https://github.com/SocialSisterYi/bilibili-API-collect)

## 授權

BewlyBewly! Ave Mujica用[AGPLv3](./LICENSE)授權，仲有以下三項附加條款（根據第7條b、c、d款）：

1. 呢個作品嘅所有複本或者修改版本，都要保留明顯嘅版權聲明同埋對原始來源嘅作者署名。

2. 如果分發呢個軟件嘅修改版本，一定要將軟件名稱改到可以分辨出嚟（例如加“-Modified”後綴），清楚標示佢已經被修改過。

3. 未經版權持有人事先書面同意，唔可以用原作者嘅項目名稱或者相關材料，嚟為基於呢個軟件衍生嘅產品做背書或者推廣。