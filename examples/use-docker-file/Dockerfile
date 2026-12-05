FROM public.ecr.aws/sam/build-ruby3.4:latest-x86_64

RUN dnf install -y libpq-devel
RUN gem update bundler

CMD "/bin/bash"
