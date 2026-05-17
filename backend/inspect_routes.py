from app.main import app
from fastapi.routing import APIRoute

for route in app.routes:
    if isinstance(route, APIRoute) and route.path == "/api/posts/create":
        print(f"PATH: {route.path}")
        print(f"METHODS: {route.methods}")
        print(f"DEPENDENCIES_COUNT: {len(route.dependencies)}")
        for i, dep in enumerate(route.dependencies):
            print(f"DEP_{i}: {dep.dependency}")
        break
else:
    print("Route /api/posts/create not found")
