---
title: "Docker 镜像加速踩坑记录：加速源没解决拉取问题，最后靠脚本一个个拉"
slug: "docker-jing-xiang-jia-su-cai-keng-ji-lu"
date: 2026-12-24
updated: 2026-12-24
category: "开发日志"
section: "开发日志"
description: "部署 Dify 1.21.0 时镜像拉取卡死的完整排查：registry-mirrors 只对 docker.io 生效且失败会静默回退、compose 批量拉取并行卡住，最后改成脚本用完整镜像域名串行拉取 + docker tag 补别名 + 差集校验 + --pull never 启动。"
---

部署 Dify 1.21.0 时镜像一直拉不下来。前后折腾了一整天，结论先说：

**配了 registry-mirrors 并没有真正解决拉取问题；`docker compose up` 的批量拉取也没有按顺序完成，最后是放弃让 compose 自己拉，改写成脚本用完整镜像地址一个个拉、再打 tag 别名，才把镜像凑齐的。**

下面按实际过程记录，包括哪些尝试是白费的。

## 一、现象

执行 `docker compose up -d`，两类报错同时出现：

```
Error response from daemon: Get "https://registry-1.docker.io/v2/":
net/http: request canceled while waiting for connection
(Client.Timeout exceeded while awaiting headers)
```

```
Image cr.weaviate.io/semitechnologies/weaviate:1.39.13
Error Get "https://reg..."
```

一开始把这两条当成同一个问题处理，实际上它们是**两条完全不同的链路**，混在一起看会误导判断。更麻烦的是：任务不是逐个报错、逐个失败，而是**整体挂在那里几十分钟不动**，所以既无法判断"哪个成功、哪个失败"，也无法判断"还剩哪些没拉"。

## 二、`registry-mirrors` 的作用范围

这是最容易搞混的一点：

- `registry-mirrors` 配置的加速源，**只对 `docker.io`（Docker Hub）生效**；
- 任何带独立域名的仓库 —— `cr.weaviate.io`、`ghcr.io`、`quay.io` —— Docker 直接连那个域名，加速器完全不参与。

所以 weaviate 那条报错，跟镜像加速配置一点关系都没有。无论怎么调 mirror，都调不好这条。

## 三、`registry-1.docker.io` 超时的真实原因：静默回退

这才是本次踩坑的核心。

Docker 拉 Docker Hub 镜像时的顺序是：

1. 先试 `daemon.json` 里配置的 mirror；
2. mirror 在半路卡住（取 token 慢、manifest 拿不到、blob 下载超时）时，Docker **没有任何告警、不打印"镜像源不可用"，直接悄悄回退去直连上游官方 `registry-1.docker.io`**；
3. 回退这一步超时，就出现上面那条报错。

于是产生几个很坑的错觉：

- `docker info | grep "Registry Mirrors"` 能看到源，**只证明配置被读进去了，不证明源可用**；
- 日志里出现 `registry-1.docker.io`，**不代表"配置被绕过"**，而是 mirror 已经失败了一次；
- 公共免费加速源（`docker.1ms.run`、`docker.m.daocloud.io`）有匿名限流，且是懒加载回源：冷门镜像（dify 系列）缓存未命中时，源站自己也要回 docker.io 取，链路更长、更容易超时。

**小结：这条链路的问题，靠"再换一个加速源"是修不好的。我试过换源、只保留单个源、重启 dockerd，问题依旧，只是卡住的位置不同。**

## 四、`docker compose up` 为什么"没有按顺序完成任务"

这一点必须纠正一个直觉：compose 的批量拉取**不是一个接一个排队执行**。它会同时推进多个服务的镜像拉取，进度条上是并列的好几行。

结果是：

- 任何一个镜像链路卡住，整个 `up` 就不会结束；
- 由于卡住的是网络等待，不是明确报错，你看到的只是进度条长时间停在某个百分比；
- `up 12/78` 这种计数也不代表"已完成 12 个、还剩 66 个"这种顺序语义，它是阶段性任务计数，和镜像是否真拉完没有对应关系。

所以"跑一趟 compose up 让它自己拉完"这条路，在这个网络环境下走不通。

## 五、真正落地的方式：脚本逐个拉 + 打 tag

### 1. 为什么是"完整域名 + tag 别名"

关键区别：

| 写法 | 走什么链路 | 是否静默回退 | 本环境是否可用 |
| --- | --- | --- | --- |
| `docker pull busybox:latest` | 交给 dockerd，走 `registry-mirrors` 候选列表 | ✅ 会回退，超时切官方 Hub | ❌ 卡死 |
| `docker pull m.daocloud.io/docker.io/library/busybox:latest` | 直接指定仓库域名，绕过 registry-mirrors 候选逻辑 | ❌ 不回退 | ✅ 可控 |


第二种写法把"选哪个源"这件事从 dockerd 手里拿回来，变成显式指定。缺点是拉下来的镜像名字带了 `m.daocloud.io/docker.io/` 前缀，而 compose yaml 里写的是原始镜像名（如 `langgenius/dify-api:1.21.0`），**必须 `docker tag` 补一个原始名字的别名**，compose 才认。

`docker tag` 只是给同一个镜像 ID 加别名，不复制数据、不额外占磁盘：

```bash
docker pull m.daocloud.io/docker.io/library/busybox:latest
docker tag  m.daocloud.io/docker.io/library/busybox:latest busybox:latest
```

注意官方镜像的路径里要带 `library/`，`redis`、`nginx`、`busybox` 都是这个规则，漏了会 404。

### 2. 串行脚本

脚本内一层一层调用，**一个 pull 完整结束（成功或失败）才进下一个**，不会并发批量卡死，也便于判断卡在哪一个：

```bash
#!/bin/bash
pull_tag(){
    src="$1"; dst="$2"
    echo ">>> pull $dst"
    docker pull "$src"
    docker tag  "$src" "$dst"
}

pull_tag m.daocloud.io/docker.io/langgenius/dify-api:1.21.0            langgenius/dify-api:1.21.0
pull_tag m.daocloud.io/docker.io/langgenius/dify-web:1.21.0            langgenius/dify-web:1.21.0
pull_tag m.daocloud.io/docker.io/langgenius/dify-agent-backend:1.21.0  langgenius/dify-agent-backend:1.21.0
pull_tag m.daocloud.io/docker.io/langgenius/dify-sandbox:0.2.15        langgenius/dify-sandbox:0.2.15
pull_tag m.daocloud.io/docker.io/langgenius/dify-agent-local-sandbox:1.21.0 langgenius/dify-agent-local-sandbox:1.21.0
pull_tag m.daocloud.io/docker.io/langgenius/dify-plugin-daemon:0.6.17-local langgenius/dify-plugin-daemon:0.6.17-local
pull_tag m.daocloud.io/docker.io/library/redis:6-alpine                redis:6-alpine
pull_tag m.daocloud.io/docker.io/library/nginx:latest                  nginx:latest
pull_tag m.daocloud.io/docker.io/ubuntu/squid:latest                   ubuntu/squid:latest
pull_tag m.daocloud.io/docker.io/library/busybox:latest                busybox:latest

echo "全部 pull + tag 完成"
```

脚本开头没有 `set -e`，某一条失败不会中断后面的，这既是好事（不会白等）也是坑（**跑完必须单独校验，不能看屏幕输出就认为全成功**）。失败的那条重跑脚本即可，已成功的会很快跳过。

### 3. 校验脚本：判断"还缺哪些"

不要用 `docker compose images`，它只能看到已经创建过容器的服务。正确做法是用 `config --images` 拿期望清单，和本地镜像列表做差集：

```bash
#!/bin/bash
COMPOSE_IMGS=$(docker compose config --images | sort -u)
LOCAL_IMGS=$(docker images --format '{{.Repository}}:{{.Tag}}' | sort -u)
echo "===== 缺失镜像 ====="
for img in $COMPOSE_IMGS; do
  if ! echo "$LOCAL_IMGS" | grep -q "^${img}$"; then
    echo "MISS: $img"
  fi
done
```

要点：

- `docker compose config --images` 会输出**所有 profile 的镜像**，`postgres`、`mysql`、各种向量库都会列出来，这些 MISS 在不启用对应 profile 时可以忽略；
- `docker compose up` 时**若某个服务被选中就一定会尝试拉它的镜像**，`.env` 里把 `DATABASE_URL` 指向外部库，并不等于 compose 不会启动内置 db 容器，这是两件事；
- 检查 `.env` 或 shell 里有没有 `COMPOSE_PROFILES`，它会在你不带 `--profile` 时自动启用 profile，这可能就是"我明明没开，却在拉 postgres 镜像"的原因。

### 4. 启动时锁死网络

镜像凑齐后，启动必须带 `--pull never`，强制只使用本地镜像，缺失就报错退出，不会又触发一次联网拉取：

```bash
docker compose down
docker compose up -d --pull never
```

## 六、顺手记的几个小坑

### `/v2/` 返回 401 是正常的

```bash
curl -i https://docker.m.daocloud.io/v2/
```

```
HTTP/2 401
www-authenticate: Bearer realm="https://m.daocloud.io/auth/token",service="docker.m.daocloud.io"
docker-distribution-api-version: registry/2.0
```

Registry V2 规范里裸访问 `/v2/` 本来就要先鉴权，`WWW-Authenticate` 就是告诉客户端去哪儿换 token；`docker pull` 内部会自动完成这步，curl 手工请求不会。

| 现象 | 含义 |
| --- | --- |
| 401 且带 `WWW-Authenticate` | 链路通，Registry 正常 |
| `302 Found`（nginx 页面） | 访问到站点根路径了，测错了位置 |
| 连接超时 / 拒绝 / DNS 失败 / 证书报错 | 源不可用 |


更贴近真实拉取的测法是直接要 manifest，能覆盖 token、manifest、blob 整条链路：

```bash
curl -m 10 \
  -H "Accept: application/vnd.docker.distribution.manifest.v2+json" \
  https://docker.m.daocloud.io/v2/library/hello-world/manifests/latest
```

### 改 `daemon.json` 的顺序

```bash
# 1. 先看清目录里有什么
if [ -d "/etc/docker" ]; then ls -la /etc/docker; else echo "/etc/docker 不存在"; fi

# 2. 文件存在时先备份（tee / mv 是覆盖写入，必须先备份）
FILE=/etc/docker/daemon.json
if [ -f "$FILE" ]; then sudo cp "$FILE" "$FILE.bak.$(date +%Y%m%d-%H%M%S)"; fi

# 3. 只改需要改的字段（整段替换会把 features 等已有配置丢掉）
jq '.["registry-mirrors"] = ["https://docker.m.daocloud.io"]' /etc/docker/daemon.json \
  > /tmp/daemon.json && sudo mv /tmp/daemon.json /etc/docker/daemon.json

# 4. 校验 JSON，写错会导致 dockerd 起不来
python3 -m json.tool /etc/docker/daemon.json
sudo dockerd --validate --config-file /etc/docker/daemon.json

# 5. 生效并确认
sudo systemctl daemon-reload && sudo systemctl restart docker
docker info | grep -i "Registry Mirrors"
```

`registry-mirrors` 里别堆一长串源，一个卡住会把整条链路拖到超时。

### 脚本相关

- Windows 复制粘贴过来的 `.sh` 会带 CRLF（`^M`），bash 读脚本时静默退出、**一点输出都没有**。修复：`sed -i 's/\r$//' pull-dify.sh`；排错时用 `bash pull-dify.sh`（不需要 +x，也能看到报错）；
- `chmod +x` 的 `x` 是执行权限，没有 `x` 只能用 `bash 脚本`；`./` 表示"当前目录下的这个文件"；
- LinuxMirrors 安装脚本参数拼写要核对：`--install-latested` 多了个字母会直接报未知参数，正确是 `--install-latest`；只换加速源加 `--only-registry` 就够，不用重装。

### 镜像短名的 namespace 陷阱

| 写法 | 实际指向 | 是否走加速 |
| --- | --- | --- |
| `cr.weaviate.io/semitechnologies/weaviate:1.39.13` | Weaviate 自有 Registry | 不走，直连超时 |
| `semitechnologies/weaviate:1.39.13` | `docker.io/semitechnologies/weaviate` | 走 |
| `weaviate:1.39.13` | `docker.io/library/weaviate` | 走，但不是同一个镜像 |

短名省略的只是 `library/`，不是省略任意 namespace。写成 `weaviate:xxx` 拉到的是另一个镜像。

> 遗留风险：Weaviate 官方主推 `cr.weaviate.io`，Docker Hub 上的镜像不保证完全同步，升级前要先确认对应 tag 存在。

## 七、排查清单

1. `docker info | grep -A5 "Registry Mirrors"`：只证明配置加载，不证明源可用；
2. `journalctl -u docker --since "10 minutes ago"`：看有没有配置解析报错；
3. 先把报错里的域名拆开：`docker.io` 和第三方 registry 是两条不同链路；
4. 测 manifest，别只裸测 `/v2/`；
5. `registry-mirrors` 不要堆多个源，单源卡住会拖到整体超时；
6. 需要代理出网的机器，代理要配给 dockerd 守护进程，shell 里的 `http_proxy` 对它无效；
7. containerd 环境（k8s、部分新版发行版）不读 `/etc/docker/daemon.json`，改错文件等于没改；
8. 判断镜像有没有就绪，用"期望清单 vs 本地列表"做差集，别用 `docker compose images`。

## 八、结论

1. **镜像加速这条路没有解决问题。** `registry-mirrors` 是"优先候选 + 静默回退"，不是"强制拦截"。源不可用时 Dockerd 不给任何提示就直连官方 Hub，所以"配了加速还是超时"是必然会发生的情况，换源也只是换卡住的位置。
2. **`docker compose up` 的批量拉取没有按顺序完成任务。** 它是多服务并行推进，不是排队逐个执行；任何一条链路卡住，整个 up 就停在那里，既看不出进度也看不出谁失败。
3. **最终生效的做法是：放弃让 compose 自动拉，改成脚本用完整镜像域名串行逐个拉取，拉完 `docker tag` 补原始别名，再用校验脚本确认无缺失，最后 `--pull never` 启动。** 慢是慢，但每一步都可控、可重跑、可确认。
4. 三个容易漏的动作：`library/` 路径不能漏、`docker tag` 别名不能漏、启动参数 `--pull never` 不能漏。

> （注：部分内容由豆包 AI 生成）
