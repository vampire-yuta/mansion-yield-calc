APP     := mansion-yield-calc
SERVER  := root@172.16.0.8
PROFILE := youtube-uploader
REMOTE  := /root/$(APP)
PORT    := 8082

# タグ管理: make deploy TAG=v2
TAG ?= v1

.PHONY: build send deploy install update

## ローカルでDockerビルド確認（任意）
build:
	docker build -t $(APP):$(TAG) .

## ソースをlockey-k8sに転送
send:
	ssh $(SERVER) "mkdir -p $(REMOTE)"
	scp -r src/ nginx/ helm/ Dockerfile $(SERVER):$(REMOTE)/

## 初回インストール（Helm install）
install: send
	ssh $(SERVER) "cd $(REMOTE) && \
	  docker build -t $(APP):$(TAG) . && \
	  minikube image load $(APP):$(TAG) --profile $(PROFILE) && \
	  helm install $(APP) helm/ --set image.tag=$(TAG) --kubeconfig /root/.kube/config"

## 更新デプロイ（タグを上げてイメージ差し替え）
update: send
	ssh $(SERVER) "cd $(REMOTE) && \
	  docker build -t $(APP):$(TAG) . && \
	  minikube image load $(APP):$(TAG) --profile $(PROFILE) && \
	  kubectl set image deploy/$(APP) app=$(APP):$(TAG)"

## エイリアス
deploy: update

## lockey-k8s 上のログ確認
logs:
	ssh $(SERVER) "kubectl logs -l app=$(APP) --tail=50 -f"

## ステータス確認
status:
	ssh $(SERVER) "kubectl get pod,svc -l app=$(APP)"

## --- 初回セットアップメモ ---
## 以下はサーバ上で一度だけ手動実行が必要:
##
##   # socatでポートフォワード (LoadBalancer IP → localhost:PORT)
##   # /etc/systemd/system/mansion-yield-calc-proxy.service を作成:
##   #   ExecStart=/usr/bin/socat TCP-LISTEN:8083,fork TCP:<LoadBalancer-IP>:8082
##
##   # tailscale serveで公開 (youtube-uploaderと同じサーバで追加ポート)
##   #   tailscale serve --bg 8083
##   #   → https://k8s.taile2095.ts.net:8083/ でアクセス可能
