# Keep the data directory on the same MySQL 8.0 release. Only update Oracle Linux packages.
FROM mysql:8.0.46
# The application uses the mysql CLI and mysqldump, not mysqlsh's embedded Python stack.
# Starting as mysql also removes the need for the root-to-mysql gosu helper.
RUN rpm -e mysql-shell && \
    microdnf -y --disablerepo='*' --enablerepo=ol9_baseos_latest --enablerepo=ol9_appstream \
        --setopt=install_weak_deps=0 upgrade && \
    microdnf clean all && \
    rm -f /usr/local/bin/gosu && \
    mysql --version && mysqldump --version && mysqld --version
USER mysql
