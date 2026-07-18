APP      := mansion-yield-calc
SERVER   := yuta@172.16.0.51
KUBE_CTX := onprem-k3s
NAMESPACE := mansion-yield-calc

# タグ管理: make deploy TAG=v2
TAG ?= v1

.PHONY: build image-load deploy install update logs status

## ローカルでDockerビルド
build:
	docker build -t $(APP):$(TAG) .

## ビルド→k3sノードのcontainerdへ取り込み
image-load: build
	docker save $(APP):$(TAG) -o /tmp/$(APP)-$(TAG).tar
	scp /tmp/$(APP)-$(TAG).tar $(SERVER):/tmp/
	ssh $(SERVER) "sudo -n k3s ctr images import /tmp/$(APP)-$(TAG).tar && rm /tmp/$(APP)-$(TAG).tar"
	rm -f /tmp/$(APP)-$(TAG).tar

## 初回インストール（Helm install）
install: image-load
	helm upgrade --install $(APP) helm/ \
	  --kube-context $(KUBE_CTX) \
	  --namespace $(NAMESPACE) --create-namespace \
	  --set image.tag=$(TAG)

## 更新デプロイ（タグを上げてイメージ差し替え）
update: image-load
	kubectl --context $(KUBE_CTX) -n $(NAMESPACE) set image deploy/$(APP) app=$(APP):$(TAG)

## エイリアス
deploy: update

## ログ確認
logs:
	kubectl --context $(KUBE_CTX) -n $(NAMESPACE) logs -l app=$(APP) --tail=50 -f

## ステータス確認
status:
	kubectl --context $(KUBE_CTX) -n $(NAMESPACE) get pod,svc
