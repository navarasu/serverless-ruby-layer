# Lambda loads layer gems from /opt/ruby/gems/<ruby ABI version>, so install them there.
build-GemLayer:
	bundle config set --local path /tmp/bundle
	bundle install
	mkdir -p "$(ARTIFACTS_DIR)/ruby/gems"
	cp -r /tmp/bundle/ruby/* "$(ARTIFACTS_DIR)/ruby/gems/"
