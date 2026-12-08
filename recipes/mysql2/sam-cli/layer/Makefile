# sam build runs this: serverless-ruby-layer builds the layer in the AWS SAM build image (needs Node.js)
build-GemLayer:
	npx --yes serverless-ruby-layer@^1.9.0 build . --out "$(ARTIFACTS_DIR)" --runtime ruby3.4 --arch arm64 --packages mariadb-connector-c-devel --libs /usr/lib64/libmariadb.so.3
