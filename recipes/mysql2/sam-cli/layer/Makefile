# sam build runs this (needs Docker and Node.js)
build-GemLayer:
	npx --yes serverless-ruby-layer@^1.9.0 build . --out "$(ARTIFACTS_DIR)" \
	  --runtime ruby3.4 \
	  --arch arm64 \
	  --packages mariadb-connector-c-devel \
	  --libs /usr/lib64/libmariadb.so.3
