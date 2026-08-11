FROM node:20-alpine

WORKDIR /app

COPY package.json ./
# Run npm install with force if needed, but clean install is preferable
RUN npm install

COPY . .

EXPOSE 5173

# Expose Vite on all network interfaces
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
