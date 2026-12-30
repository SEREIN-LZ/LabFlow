FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends poppler-utils \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY LabFlow/index.html LabFlow/about.html LabFlow/app.js LabFlow/styles.css ./LabFlow/
COPY LabFlow/vendor ./LabFlow/vendor
COPY LabFlow/screenshots/final-home.png LabFlow/screenshots/real-upload-result-final.png LabFlow/screenshots/print-report-page1.png LabFlow/screenshots/labflow-report-sample.pdf ./LabFlow/screenshots/
COPY LabFlow-server/server.mjs ./LabFlow-server/

# Keep assets readable when the platform runs the container as a non-root UID.
RUN chmod -R a+rX /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8080

EXPOSE 8080
CMD ["node", "LabFlow-server/server.mjs"]
