# aichan-mmv-gallery

AI 娘（DeepSeek 鯨魚娘、Claude 娘、GPT 白龍娘、Gemini 娘、Grok 娘等）角色圖庫，以及四支 MMV 的製作素材與腳本：

- **《潮與牆》**：AI 娘中世紀戰爭 MMV（開源聯盟 vs 閉源帝國）
- **《浪尖》**：2026 股市年度總結 MMV，DeepSeek 鯨魚娘串場
- **《深淵女皇》**：Q 版女僕一路升為女皇的卡點 MV（EDM trap）
- **《將軍 CHECKMATE》**：棋盤小兵升變為后的卡點 MV（巴洛克管弦 trap，140 BPM），去背角色＋程式特效演出

## 資料夾

| 資料夾 | 內容 | 張數 |
|---|---|---|
| `characters/ai-chan-sheets/` | 10 位 AI 娘設定圖：三視圖、表情、服裝、道具（每位 22 張） | 220 |
| `characters/deepseek-pose-gallery/` | DeepSeek 鯨魚娘姿勢圖（above／below 兩組） | 80 |
| `characters/deepseek-cutouts/` | 鯨魚娘去背貼紙圖（透明底 PNG） | 94 |
| `wave-2026/scenes/` | 《浪尖》場景圖：交易桌、海底、浪頭、天空、黃金、比特幣等 | 37 |
| `tide-and-wall/backgrounds/scenes/` | 《潮與牆》場景背景（1920×1088） | 107 |
| `tide-and-wall/backgrounds/alt-angles/` | 同場景的替代機位 | 80 |
| `tide-and-wall/backgrounds/panorama/` | 大場面全景 | 12 |
| `tide-and-wall/backgrounds/muse/` | 補充場景 | 13 |
| `tide-and-wall/backgrounds/burst-states/` | 爆裂、崩塌狀態 | 8 |
| `tide-and-wall/props-closeups/` | 道具與特寫：地圖、鐵閘、巨弩、旗幟、書頁、鑰匙等 | 27 |
| `tide-and-wall/armies/` | 各陣營軍隊 | 50 |
| `tide-and-wall/characters/poses/` | 角色姿勢、關鍵張 | 147 |
| `tide-and-wall/characters/variants/` | 姿勢微變體 | 45 |
| `tide-and-wall/characters/inbetweens/` | 補間張 | 20 |
| `tide-and-wall/characters/rig-layers/` | 武器、部位分層（做局部動作用） | 41 |
| `tide-and-wall/characters/sd-layers/` | 部位分層測試 | 20 |
| `tide-and-wall/cutouts/` | 角色去背圖 | 95 |
| `tide-and-wall/fx/` | 特效素材：箭雨、燃燒書頁、碎石等 | 28 |
| `abyss-empress/scenes/` | 《深淵女皇》場景與分鏡圖 | 33 |
| `abyss-empress/scenes-v2/` | 第二版補充場景與特寫 | 26 |
| `abyss-empress/alt-angles/` | 同場景的替代機位、局部特寫 | 18 |
| `abyss-empress/cutouts/` | 白底去背貼紙（每張附 `_ol` 黑描邊版） | 20 |
| `abyss-empress/ref/` | 角色定裝參考 | 1 |
| `checkmate/scenes/` | 《將軍》場景與分鏡圖 | 65 |
| `checkmate/poses/` | Q 版角色姿勢庫（綠底 1728×2304，給去背腳本）：四套服裝、走跑逐格循環、舞蹈 | 87 |
| `checkmate/poses/candidates/` | 姿勢候選（未採用或替換前的版本） | 14 |
| `checkmate/stages/` | 無人物舞台（給去背角色站上去） | 14 |
| `checkmate/cutouts/` | 道具去背圖：王冠、卷軸、烏鴉、金幣、紙頁等 | 26 |
| `checkmate/ref/` | 角色定裝參考 | 3 |
| `tools/` | 製作腳本（見下） | 106 |

## 腳本（`tools/`）

Python（PIL、numpy）＋ ffmpeg，Windows 環境寫成，路徑需依自己的環境修改。

**`tools/wave-2026/`（《浪尖》）**

| 檔案 | 用途 |
|---|---|
| `eng.py` | 逐格合成引擎：鏡頭、裁切推拉、角色貼紙外框、K 棒、走勢圖、計數器、卡拉 OK 字幕、閃白／震動／色差等後製事件 |
| `eng_long.py` | 數十年月線長圖，從 2026 拉遠到全歷史 |
| `eng_run.py` | 行情奔跑：線頭跟拍、玻璃碎字、閃電、碎片 |
| `eng_sea.py` | 海面線圖：水面、水下光紋、氣泡、浪花 |
| `eng_vt.py` | VTuber 版行情：大 K 棒從開盤長到收盤、長 K 特效、角色固定側邊並隨事件換動作與外框色圈 |
| `cutout2.py` | 白底圖去背，輸出乾淨的透明 PNG |
| `muse.py`、`muse_jobs.py` | fal Meta Muse 批次生圖與提示詞（金鑰讀環境變數 `FAL_KEY`） |
| `par_render.py`、`clip.py` | 多程序平行渲染整片／片段，接上混音 |
| `still1.py`、`stills.py` | 抽單格預覽 |
| `sfx_mix.py`、`sfx_meas.py` | 小中大三層音效混音（輪替、隨機音高、ducking）、量測素材頻段與響度 |
| `beats.py`、`song_info.py` | 節拍與段落分析 |
| `mkreq.py`、`yue.py`、`song_batch.sh` | YuE 歌曲生成請求與批次 |
| `up_muse.py` | RealESRGAN 放大 |
| `sheet_rgba.py` | 透明圖總覽表 |

**`tools/tide-and-wall/`（《潮與牆》）**

| 檔案 | 用途 |
|---|---|
| `render2.py`、`par_render2.sh` | 剪輯表渲染器與平行渲染 |
| `sfx3.py` | 分層音效混音 |
| `upscale.py` | 放大 |
| `parts_split.py`、`weapon_layer.py` | 部位、武器分層拆圖 |
| `jitter.py`、`shake.py`、`ecu_check.py` | 鏡頭抖動量測、震動、大特寫檢查 |
| `sheet2.py`、`contact.py`、`fsheet.py`、`shotinfo.py` | 縮圖表、鏡頭資訊 |
| `seedream.py`、`sd.py`、`prompt_lib.py` | fal Seedream／本機模型生圖與提示詞庫（金鑰讀環境變數 `FAL_KEY`） |
| `dl_aichan.py` | 下載 AI 娘設定圖 |
| `beats.py`、`abc_sections.py`、`audio_scan.py`、`yue.py` | 節拍、ABC 譜段落、音訊分析、YuE 生成 |

**`tools/abyss-empress/`（《深淵女皇》）**

Python 逐格合成（PIL、numpy）＋多程序平行渲染＋ffmpeg。

| 檔案 | 用途 |
|---|---|
| `render/engine.py`、`render/engine2.py` | 合成引擎：鏡頭推拉、分格、貼紙、後製；v2 加雙色調、轉場、速度線、切片錯位、抽幀、書法字效 |
| `render/timeline.py`、`render/tl2.py` | 時間軸（v1／v2），每一刀以 `B(小節, 拍)` 定位 |
| `render/typo.py` | 字效：純色系統，可讀性靠 scrim 或色塊 |
| `render/mv.py`、`render/mv2.py` | 抽幀與平行渲染入口 |
| `tools/beats.py` | 節拍分析：onset＋DP beat tracking＋小節相位＋能量曲線 |
| `tools/r2t2_bars.py`、`tools/wseg.py` | 逐小節歌詞辨識（本機 llama-server）、whisper 段落整理 |
| `tools/cutout.py` | 白底去背＋黑描邊版 |
| `tools/petals.py` | 從純色底花瓣影片摳出花瓣精靈 |
| `tools/sheet.py`、`tools/gridsheet.py` | 縮圖總表、10% 格線座標表 |
| `music/` | YuE2 生歌腳本、繁簡歌詞、請求檔、ABC 譜（`gen_song.py` 讀環境變數 `YUE2_DIR`） |

字型路徑讀環境變數 `NOTO_CJK_FONT`。

**`tools/checkmate/`（《將軍 CHECKMATE》）**

Canvas 2D 逐幀引擎，無頭 Edge 多開渲染（每幀 JPEG 回傳 Python → ffmpeg），時間以小節／拍表示。

| 檔案 | 用途 |
|---|---|
| `render/run.py`、`render/server.py` | 調度：本機 server、多開無頭 Edge、動態分派、分段編碼、混音；抽幀、逐層計時 |
| `render/index.html` | 渲染頁 |
| `render/engine.js` | 節拍時間、素材依時段載入、鏡頭、零件、線條、字效、特效素材、分格、紙紋顆粒暗角 |
| `render/actor.js` | 演員系統（姿勢切換、slide／hop／dash、逐格循環、殘影）、刀光、衝擊幀、碎片、擬聲字、轉場 |
| `render/timeline.js`、`render/_secA.js`、`render/_secB.js`、`render/_rap2.js` | 全片分鏡時間軸與分段草稿 |
| `tools/chroma.py`、`tools/srch.py` | 綠幕去背＋白邊貼紙、量原圖人物身高 |
| `tools/cutout.py`、`tools/split_parts.py` | 白底去背、多物件拆圖 |
| `tools/sheet.py`、`tools/psheet.py`、`tools/cutsheet.py`、`tools/gridsheet.py`、`tools/gridsheet2.py` | 抽幀總表、直式總表、去背檢查（洋紅底）、格線量座標 |
| `tools/score_map.py`、`tools/cmp_songs.py`、`tools/pitch_track.py` | ABC 譜對時間、候選歌比較、主旋律音高 |
| `tools/r2t2_speech.py` | 本機 R2T2 語音轉錄（模型路徑讀環境變數 `LLAMA_DIR`、`R2T2_MODEL`、`R2T2_MMPROJ`） |
| `tools/petals.py` | 從純色底花瓣影片摳出花瓣精靈 |
| `music/` | YuE2 生歌腳本、繁簡歌詞、各候選請求檔與 ABC 譜 |

ABC 譜檢查工具 `abc_tools.py` 來自 [YuE](https://github.com/multimodal-art-projection/YuE)（`skills/yue2-music/scripts/`），未附在本 repo。特效影片素材取自 [Mixkit](https://mixkit.co/)（Mixkit License 不允許單獨再散布，未附）；字型為齊伋體、源雲明體（OFL），請自行下載。

## 來源與授權

- `characters/ai-chan-sheets/`：來自 [lmy414/ai-chan-sheets](https://github.com/lmy414/ai-chan-sheets)，基於 ZipZipPipe（胖次狐）的 AI 娘立繪，授權 **CC BY-NC-SA 4.0**（非商業）。
- 其餘角色圖、場景圖、去背圖與特效圖以上述角色設定為基礎，用 AI 生成或後製而成，一併以 **[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)** 釋出：可轉載、改作，需標示來源、非商業使用、以相同授權分享。
- 《深淵女皇》《將軍》的場景、姿勢、舞台、去背圖為 AI 生成或後製，同樣以 **CC BY-NC-SA 4.0** 釋出。
- `tools/` 內的程式碼以 MIT 授權釋出。
