FROM nginx:alpine

# Xóa file mặc định của Nginx
RUN rm -rf /usr/share/nginx/html/*

# Copy thẳng thư mục dist (đã build thành công ở máy local) vào Nginx
COPY frontend/dist /usr/share/nginx/html

# Copy file cấu hình Nginx đè lên
COPY nginx/nginx.conf /etc/nginx/nginx.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]