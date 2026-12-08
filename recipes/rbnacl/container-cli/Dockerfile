# build/layer is made by ./build.sh (serverless-ruby-layer, in the AWS SAM build image).
FROM public.ecr.aws/lambda/ruby:3.4
COPY build/layer/ /opt/
COPY handler.rb ${LAMBDA_TASK_ROOT}/
CMD ["handler.hello"]
