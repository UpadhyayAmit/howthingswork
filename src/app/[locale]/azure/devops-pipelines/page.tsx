"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import type { UseCase } from "@/app/_ui/RealWorldUseCase";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const DevOpsPipelinesVisualizer = dynamic(
  () => import("./DevOpsPipelinesVisualizer"),
  { ssr: false, loading: () => <VisualizerSkeleton /> }
);

const CODE_EXAMPLE = `# azure-pipelines.yml - build once, promote the same artifact
trigger:
  branches:
    include:
      - main

variables:
  buildConfiguration: Release
  artifactName: webapp

stages:
- stage: Build
  jobs:
  - job: BuildAndTest
    pool:
      vmImage: ubuntu-latest
    steps:
    - task: UseDotNet@2
      inputs:
        packageType: sdk
        version: 8.x
    - script: dotnet restore
    - script: dotnet build --configuration $(buildConfiguration) --no-restore
    - script: dotnet test --configuration $(buildConfiguration) --no-build
    - task: DotNetCoreCLI@2
      inputs:
        command: publish
        publishWebProjects: true
        arguments: --configuration $(buildConfiguration) --output $(Build.ArtifactStagingDirectory)
        zipAfterPublish: true
    - publish: $(Build.ArtifactStagingDirectory)
      artifact: $(artifactName)

- stage: Staging
  dependsOn: Build
  jobs:
  - deployment: DeployStaging
    environment: app-staging
    strategy:
      runOnce:
        deploy:
          steps:
          - download: current
            artifact: $(artifactName)
          - task: AzureWebApp@1
            inputs:
              azureSubscription: sc-prod
              appName: app-orders-prod
              deployToSlotOrASE: true
              slotName: staging
              package: $(Pipeline.Workspace)/$(artifactName)/**/*.zip

- stage: Production
  dependsOn: Staging
  jobs:
  - deployment: SwapProduction
    environment: app-production   # approval checks live here
    strategy:
      runOnce:
        deploy:
          steps:
          - task: AzureAppServiceManage@0
            inputs:
              azureSubscription: sc-prod
              WebAppName: app-orders-prod
              SourceSlot: staging
              SwapWithProduction: true`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Trigger creates a run",
    body: "A commit, pull request, scheduled trigger, or manual queue creates an immutable pipeline run. The run captures the YAML version, source commit SHA, variables, and permissions at that moment. That snapshot matters: changing YAML after a run starts does not change the active run.",
  },
  {
    title: "Agent executes jobs in isolated workspaces",
    body: "Each job runs on an agent: Microsoft-hosted, self-hosted, or containerized. The agent checks out source, restores tools, runs steps, and streams logs back to Azure DevOps. Jobs do not share filesystem state unless you explicitly publish artifacts, cache dependencies, or use pipeline variables.",
  },
  {
    title: "Build once, publish an artifact",
    body: "The build stage compiles and tests the application, then publishes a versioned artifact. Later stages should deploy that exact artifact instead of rebuilding from source. Rebuilding per environment creates drift: staging and production may not actually run the same bits.",
  },
  {
    title: "Deployment jobs target environments",
    body: "Deployment jobs bind a release to an environment such as staging or production. Environments can enforce approvals, business-hour checks, branch controls, and resource history. They also give an audit trail of what version went where and who approved it.",
  },
  {
    title: "Gates decide whether promotion continues",
    body: "Quality gates stop bad changes before production: unit tests, vulnerability scans, infrastructure validation, smoke tests, approval checks, and health probes. A good pipeline fails early for code issues and blocks late for human or operational risk.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  {
    term: "Stage",
    definition: "A major phase of the pipeline such as Build, Staging, or Production. Stages define dependency order and are the natural place for approvals and promotion boundaries.",
    icon: "ST",
  },
  {
    term: "Job",
    definition: "A set of steps that runs on one agent. Jobs can run in parallel, but each job gets its own workspace unless artifacts or caches are used.",
    icon: "JB",
  },
  {
    term: "Artifact",
    definition: "The packaged output of a build. Production should deploy the same artifact that passed tests in earlier stages, not a fresh rebuild.",
    icon: "PK",
  },
  {
    term: "Environment",
    definition: "A deployment target with history, approvals, checks, and resource metadata. Use environments for staging and production instead of plain script steps.",
    icon: "EN",
  },
  {
    term: "Service Connection",
    definition: "The identity and credentials Azure DevOps uses to deploy into Azure. Prefer workload identity federation or managed service principals over long-lived secrets.",
    icon: "ID",
  },
  {
    term: "Deployment Slot",
    definition: "An App Service staging slot lets you deploy, warm, test, and then swap to production with minimal downtime.",
    icon: "SL",
  },
];

const USE_CASES: UseCase[] = [
  {
    title: "Production Ran Different Code Than Staging",
    scenario: "A team had separate staging and production stages, but each stage rebuilt the app from source before deploying. Staging passed smoke tests. Production failed with a dependency mismatch 20 minutes later.",
    problem: "The production stage restored a newer transitive package version because the dependency lock was not enforced. Staging and production looked like the same commit, but they were not the same artifact.",
    solution: "Changed the pipeline to build once, publish a zipped artifact, and deploy that artifact to every environment. Added lock-file restore and artifact checksum logging.",
    takeaway: "A release pipeline should promote an artifact, not a Git branch. Build once, verify once, promote the same bits.",
  },
  {
    title: "Approval Gate Bypassed by a Script Task",
    scenario: "Production deployments required approval in Azure DevOps, but one YAML path used a regular job with an Azure CLI task instead of a deployment job.",
    problem: "Environment approvals only apply to deployment jobs targeting that environment. The script had production credentials through a service connection, so it deployed without triggering the approval gate.",
    solution: "Moved all production changes into deployment jobs targeting the production environment. Scoped the production service connection to only those jobs and enabled branch controls.",
    takeaway: "Approvals protect environments, not arbitrary scripts. Use deployment jobs for anything that changes production.",
  },
  {
    title: "Slot Swap Sent Staging Settings to Production",
    scenario: "A pipeline deployed to an App Service staging slot and swapped to production. After the swap, the app started calling staging dependencies from production traffic.",
    problem: "Several app settings were not marked slot-sticky. During the swap, environment-specific settings moved with the app code.",
    solution: "Marked database connections, API endpoints, and feature flags as deployment slot settings. Added a pre-swap validation step that compares slot-sticky settings against an allowlist.",
    takeaway: "Deployment automation must know platform behavior. Slot swaps are safe only when slot-specific settings stay pinned to the slot.",
  },
];

export default function DevOpsPipelinesPage() {
  return (
    <MotionFade>
      <Section
        title="Azure DevOps Pipelines"
        subtitle="How YAML pipelines move code from commit to production through agents, artifacts, environments, approvals, and deployment gates."
      >
        <DevOpsPipelinesVisualizer />
        <ConceptExplainer
          overview="Azure DevOps Pipelines is a CI/CD orchestration system. A pipeline run starts from a commit or manual trigger, executes jobs on agents, publishes immutable artifacts, and promotes those artifacts through environments. The important internal idea is separation of concerns: build creates the package, release promotes the same package, and environments apply checks before production changes happen."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "YAML pipeline with artifact promotion, staging slot deploy, and production swap", code: CODE_EXAMPLE }}
          whyItMatters="Pipelines are production control planes. A small YAML mistake can bypass approvals, deploy different code than the version tested in staging, leak secrets through logs, or swap the wrong App Service settings. Understanding agents, artifacts, environments, service connections, and deployment jobs turns CI/CD from a pile of scripts into a reliable release system."
          pitfalls={[
            "Rebuilding per environment means staging and production may run different binaries. Build once and promote the artifact.",
            "Using a normal job for production deployment bypasses environment approval checks. Use deployment jobs that target the production environment.",
            "Service connections with broad subscription permissions are dangerous. Scope them to the resource group or workload, and prefer federated credentials over stored secrets.",
            "Secret variables are masked in logs, but derived values and transformed secrets may not be. Avoid echoing environment dumps in pipelines.",
            "App Service slot swaps can move non-sticky settings. Mark environment-specific settings as slot-sticky before automating swaps.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
