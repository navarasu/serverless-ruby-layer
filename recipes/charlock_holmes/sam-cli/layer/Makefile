# sam build runs this (needs Docker and Node.js)
build-GemLayer:
	npx --yes serverless-ruby-layer@^1.9.0 build . --out "$(ARTIFACTS_DIR)" \
	  --runtime ruby3.4 \
	  --arch arm64 \
	  --packages libicu-devel,gcc-c++,which \
	  --libs /usr/lib64/libicudata.so.67,/usr/lib64/libicui18n.so.67,/usr/lib64/libicuuc.so.67,/usr/lib64/libicuio.so.67
