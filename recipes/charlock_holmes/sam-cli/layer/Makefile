# sam build runs this: serverless-ruby-layer builds the layer in the AWS SAM build image (needs Node.js)
build-GemLayer:
	npx --yes serverless-ruby-layer@^1.9.0 build . --out "$(ARTIFACTS_DIR)" --runtime ruby3.4 --arch arm64 --packages libicu-devel,gcc-c++,which --libs /usr/lib64/libicudata.so.67,/usr/lib64/libicui18n.so.67,/usr/lib64/libicuuc.so.67,/usr/lib64/libicuio.so.67
