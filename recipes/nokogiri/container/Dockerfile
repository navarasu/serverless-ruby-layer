# Build the gems in the Lambda build image, then copy them into the Lambda runtime image.
FROM public.ecr.aws/sam/build-ruby3.4:latest-arm64 AS build
COPY Gemfile* build-layer.sh /src/
RUN bash /src/build-layer.sh /layer

FROM public.ecr.aws/lambda/ruby:3.4
COPY --from=build /layer/ /opt/
COPY handler.rb ${LAMBDA_TASK_ROOT}/
CMD ["handler.hello"]
