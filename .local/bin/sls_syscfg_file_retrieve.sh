#!/bin/bash

set -euo pipefail

CHANNEL="${1:?usage: sls_syscfg_file_retrieve.sh <channel> (channel0, channel1)}"

SYSCFG_CHANNEL_DIR="products/slsmini-pro/safety-function/config/ti-r5/${CHANNEL}"

SOURCE_REPO_SHARED_PATH="/home/tambrogini/vmshare/sls-mini"
SYSCFG_DIR_SHARED_PATH="${SOURCE_REPO_SHARED_PATH}/${SYSCFG_CHANNEL_DIR}"

SOURCE_REPO_VM_PATH="/home/tambrogini/dev/projects/sls_mini/sls-mini"
SYSCFG_DIR_VM_PATH="${SOURCE_REPO_VM_PATH}/${SYSCFG_CHANNEL_DIR}"

# Each channel holds exactly one .syscfg, as config/ti-r5/CMakeLists.txt requires.
shopt -s nullglob
SYSCFG_FILES_SHARED=("${SYSCFG_DIR_SHARED_PATH}"/*.syscfg)
(( ${#SYSCFG_FILES_SHARED[@]} == 1 )) \
    || { echo "${SYSCFG_DIR_SHARED_PATH} needs exactly one .syscfg, found ${#SYSCFG_FILES_SHARED[@]}" >&2; exit 1; }

SYSCFG_FILE_SHARED_PATH="${SYSCFG_FILES_SHARED[0]}"
SYSCFG_FILE_VM_PATH="${SYSCFG_DIR_VM_PATH}/$(basename "${SYSCFG_FILE_SHARED_PATH}")"

echo "Copying from ${SYSCFG_FILE_SHARED_PATH} to ${SYSCFG_FILE_VM_PATH}"

cp "${SYSCFG_FILE_SHARED_PATH}" "${SYSCFG_FILE_VM_PATH}"

# No sysconfig_cli.sh here: the build generates the code into out/build/<preset>/config/ti-r5/<channel>/generated/
# whenever the .syscfg changes.
