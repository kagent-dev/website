---
title: Register a CSI driver
linkTitle: CSI driver
description: Register a CSI driver with Agent Substrate so an ActorTemplate volume can use that driver's StorageClass.
weight: 50
author: kagent.dev
---

Register a CSI driver with Agent Substrate. You get a cluster-scoped CSIDriverConfig that names the driver and the controller endpoint Substrate uses when an ActorTemplate volume references that driver's StorageClass.

## Before you begin

1. Install kagent, which installs Agent Substrate and the `ate.dev/v1` CRDs. See [Install kagent]({{< link path="setup" >}}).
2. Install the CSI driver on the cluster, and note the gRPC address of its controller service.
3. Note the driver name. It has to match the StorageClass referenced in ActorTemplate volume definitions.

## Create a CSIDriverConfig

CSIDriverConfig.spec.driverName and CSIDriverConfig.spec.controllerEndpoint are required. CSIDriverConfig.spec.nodeSocketOverride is optional.

1. Apply a CSIDriverConfig. This example uses the driver name and controller endpoint from the CRD description. Set both to the values for your driver.

   ```bash
   kubectl apply -f - <<EOF
   apiVersion: ate.dev/v1
   kind: CSIDriverConfig
   metadata:
     name: hostpath
   spec:
     driverName: hostpath.csi.k8s.io
     controllerEndpoint: dns:///csi-service:9000
   EOF
   ```

   | Field | Required | Description |
   | ----- | -------- | ----------- |
   | `CSIDriverConfig.spec.driverName` | Yes | String. Standard CSI driver name, such as `hostpath.csi.k8s.io`. Length is 1 to 63 characters: an optional `substrate.io/` prefix, then DNS labels separated by dots. It matches the StorageClass referenced in ActorTemplate volume definitions. The default is unset. |
   | `CSIDriverConfig.spec.controllerEndpoint` | Yes | String. gRPC endpoint of the CSI Controller service. It must be a network URI matching `^(tcp|dns)://.+$`, such as `dns:///csi-service:9000` or `tcp://127.0.0.1:9000`. The default is unset. |
   | `CSIDriverConfig.spec.nodeSocketOverride` | No | String. Optional override for the CSI Node service socket on the worker nodes. It must match `^unix://.+$`. If empty, ATE defaults to `unix:///var/lib/kubelet/plugins/[DriverName]/csi.sock`, where `[DriverName]` is `spec.driverName`. |
   | `CSIDriverConfig.spec.tls` | No | Object. Configures TLS/mTLS for the connection to the ControllerEndpoint. The default is unset. |
   | `CSIDriverConfig.spec.tls.enabled` | Yes, when `spec.tls` is set | Boolean. Controls whether TLS is used. The default is unset. |
   | `CSIDriverConfig.spec.tls.serverName` | No | String. Expected server name (SAN) for TLS certificate verification. Required when `tls.enabled` is true. The default is unset. |
   | `CSIDriverConfig.spec.tls.usePodIdentity` | No | Boolean. Reuses Substrate's Pod Identity (SPIFFE) certificates. When `tls.enabled` is true, this must be true. Manual certificates are not yet supported. The default is unset. |

   Patterns and the other validation rules are on the CSIDriverConfig CRD.

2. Confirm the object is stored and the Driver column matches `spec.driverName`.

   ```bash
   kubectl get csidriverconfig hostpath
   ```

   Example output:

   ```console
   NAME       DRIVER                 AGE
   hostpath   hostpath.csi.k8s.io    20s
   ```
