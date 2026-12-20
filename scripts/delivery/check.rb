# Offline checks for the exercise's invariants. No Docker daemon or Kubernetes API.
require "yaml"
root = File.dirname(__FILE__)
read = ->(file) { File.read(File.join(root,file)) }
def check(test,label)
  raise "failed contract: #{label}" unless test
end
def validate(service, deployment, workflow, compose, image)
  spec=deployment.fetch("spec")
  pod=spec.dig("template","spec")
  api=pod.fetch("containers").first
  labels=spec.dig("template","metadata","labels")
  check(labels==service.dig("spec","selector") && labels==spec.dig("selector","matchLabels"),"selectors")
  check(service.dig("spec","ports",0,"targetPort")==api.dig("ports",0,"name"),"service target")
  check(api["image"]==compose.dig("services","api","image"),"image identity")
  check(api["env"].all?{|env| env["valueFrom"] && !env["value"]},"runtime references")
  %w[startup readiness liveness].each do |probe|
    get=api.fetch(probe+"Probe").fetch("httpGet")
    check(get["path"]=="/actuator/health/"+(probe=="readiness" ? probe : "liveness") && get["port"]=="http","probe "+probe)
  end
  check(workflow.dig("jobs","review","needs")=="test","promotion gate")
  check(compose.dig("services","api","environment","SPRING_DATASOURCE_URL").include?("//db:5432/"),"database DNS")
  check(image.include?("COPY --from=check /work/app.jar app.jar") && image.include?("USER 10001:10001"),"runtime stage")
end
service,deployment=read.call("kubernetes.yaml").split(/^---$/).map{|doc| YAML.safe_load(doc)}
workflow=YAML.safe_load(read.call("workflow.example.yml"))
compose=YAML.safe_load(read.call("compose.yaml"))
image=read.call("Dockerfile")
validate(service,deployment,workflow,compose,image)
[
  ->(s,d,w,c,i){s["spec"]["selector"]["app"]="old"},
  ->(s,d,w,c,i){d.dig("spec","template","spec","containers",0,"readinessProbe","httpGet")["path"]="/"},
  ->(s,d,w,c,i){w.dig("jobs","review").delete("needs")},
  ->(s,d,w,c,i){c.dig("services","api","environment")["SPRING_DATASOURCE_URL"].sub!("db:","localhost:")},
  ->(s,d,w,c,i){i.sub!("USER 10001:10001","USER 0")}
].each do |mutate|
  args=Marshal.load(Marshal.dump([service,deployment,workflow,compose,image]))
  mutate.call(*args)
  begin
    validate(*args)
    raise "negative fixture escaped"
  rescue RuntimeError => e
    raise unless e.message.start_with?("failed contract:")
    puts "Rejected #{e.message}"
  end
end
puts "Local delivery contracts passed"
