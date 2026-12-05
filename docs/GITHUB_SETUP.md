# 在这台机器上向 GitHub 推送项目

> 面向 AI 助手 / 自动化脚本：按顺序执行即可，不需要交互式登录。
> 关键结论：**凭证早就在系统里了，不要折腾 `gh auth login` 或设备码。**

---

## 0. 先决条件

- GitHub 账号：`wushaoh32`（显示名 LUmina）
- 本机已装 Git（`C:\Users\<user>\.workbuddy\binaries\PortableGit\...`）
- 用户已在浏览器里通过 **Git Credential Manager (GCM)** 授权过一次

---

## 1. 网络：必须走 7890 代理

本机环境变量里被人设了一个**不通外网**的代理：

```bash
env | grep -i proxy
# HTTP_PROXY=http://127.0.0.1:52386   ← 502 / 超时，别用
```

真正的代理在 **7890**（Clash 默认端口），浏览器走的就是它。

**判断它是否在跑：**

```bash
netstat -ano | grep "127.0.0.1:7890 .*LISTENING"
```

**给 git 配代理（一次即可）：**

```bash
git config --global http.proxy  http://127.0.0.1:7890
git config --global https.proxy http://127.0.0.1:7890
```

**给单条 curl 配代理：**

```bash
curl -x http://127.0.0.1:7890 ...
```

**验证连通：**

```bash
curl -x http://127.0.0.1:7890 -s -o /dev/null -w "%{http_code}\n" https://github.com
# 期望 200
```

> 注：GitHub Releases 的下载走 CDN，经此代理会失败（HTTP 000）。
> 需要装工具时改用 `winget install ...`，它走系统代理，是通的。

---

## 2. 凭证：直接从 Windows 凭据管理器取

**不要**跑 `gh auth login`，**不要**用设备码流程（`POST /login/device/code`）。
用户实际点的是 GCM 的授权页，设备码那条线永远 `authorization_pending`。

**直接取 token：**

```bash
printf "protocol=https\nhost=github.com\n\n" | git credential fill
```

输出形如：

```
protocol=https
host=github.com
username=wushaoh32
password=gho_xxxxxxxxxxxxxxxxxxxx
```

**在脚本里取（注意变量名别用 `UID`，它是 bash 只读变量）：**

```bash
TOKEN=$(printf "protocol=https\nhost=github.com\n\n" \
  | git credential fill 2>/dev/null \
  | grep '^password=' | cut -d= -f2-)
```

**验证 token 有效：**

```bash
curl -x http://127.0.0.1:7890 -s \
  -H "Authorization: token $TOKEN" \
  -H "Accept: application/vnd.github+json" \
  https://api.github.com/user \
  | python -c "import sys,json; d=json.load(sys.stdin); print(d['login'], d['name'])"
# 期望输出：wushaoh32 LUmina
```

---

## 3. 创建仓库

先查是否已存在（404 = 不存在）：

```bash
curl -x http://127.0.0.1:7890 -s -o /dev/null -w "%{http_code}\n" \
  -H "Authorization: token $TOKEN" \
  https://api.github.com/repos/wushaoh32/<REPO>
```

创建（`private: true` 改为 `false` 即公开）：

```bash
curl -x http://127.0.0.1:7890 -s -X POST \
  -H "Authorization: token $TOKEN" \
  -H "Accept: application/vnd.github+json" \
  -H "Content-Type: application/json" \
  -d '{"name":"<REPO>","private":true,"description":"<描述>"}' \
  https://api.github.com/user/repos
# 201 = 成功
```

---

## 4. 推送

```bash
cd <项目目录>
git init                      # 若尚未初始化
git add -A
git -c user.name="wushaoh32" \
    -c user.email="73808008+wushaoh32@users.noreply.github.com" \
    commit -m "提交说明"

git branch -M main            # GitHub 默认分支是 main
git remote add origin https://github.com/wushaoh32/<REPO>.git
git push -u origin main
```

`git push` 会自动使用 GCM 里的凭证，无需再输密码。

---

## 5. 必须做的安全处理

**① 别把 token 落盘再提交**

任何时候需要把 token 写到文件，务必：

```bash
printf "\n.tmp/\n" >> .gitignore
git check-ignore -v .tmp/xxx     # 确认被忽略
# 用完后
rm -rf .tmp
```

**② 公开前扫一遍历史**

```bash
# 找凭证特征串
git log --all -p | grep -oE "gho_[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}"

# 确认临时目录从未进过历史
git log --all --oneline -- .tmp/
```

两条都应无输出。

**③ 公开前把真实邮箱换掉**

提交记录里的真实邮箱公开后会被爬虫抓走。改成 GitHub 匿名地址：

```bash
GHID=$(curl -x http://127.0.0.1:7890 -s \
  -H "Authorization: token $TOKEN" \
  https://api.github.com/user \
  | python -c "import sys,json; print(json.load(sys.stdin)['id'])")

FILTER_BRANCH_SQUELCH_WARNING=1 git filter-branch -f --env-filter "
if [ \"\$GIT_AUTHOR_EMAIL\" = \"<真实邮箱>\" ]; then
  export GIT_AUTHOR_EMAIL=\"${GHID}+wushaoh32@users.noreply.github.com\"
fi
if [ \"\$GIT_COMMITTER_EMAIL\" = \"<真实邮箱>\" ]; then
  export GIT_COMMITTER_EMAIL=\"${GHID}+wushaoh32@users.noreply.github.com\"
fi
" -- --all

git push -f origin main
```

**④ 改成公开并验证**

```bash
curl -x http://127.0.0.1:7890 -s -X PATCH \
  -H "Authorization: token $TOKEN" \
  -H "Accept: application/vnd.github+json" \
  -d '{"private":false}' \
  https://api.github.com/repos/wushaoh32/<REPO>

# 用匿名访问验证（带 token 永远 200，验不出来）
curl -x http://127.0.0.1:7890 -s -o /dev/null -w "%{http_code}\n" \
  https://github.com/wushaoh32/<REPO>
# 期望 200
```

---

## 附：已踩过的坑

| 现象 | 原因 | 解法 |
|---|---|---|
| `curl github.com` 超时 / 502 | 环境变量指向 52386，不通外网 | 改用 `-x http://127.0.0.1:7890` |
| 设备码轮询一直 `authorization_pending` | 用户点的是 GCM 授权，不是设备码流程 | 放弃设备码，直接 `git credential fill` |
| `gh auth status` 说未登录 | gh 的 token 与 GCM 是两套 | gh 未登录不代表没凭证，先查 GCM |
| `UID=$(...)` 报 `readonly variable` | `UID` 是 bash 保留变量 | 改叫 `GHID` / `USER_ID` |
| GitHub Releases 下载 000 | CDN 走代理不通 | 用 `winget` 安装 |
| 公开后提交显示真实邮箱 | commit 里带 `user.email` | `filter-branch` 换成 noreply 地址 |
