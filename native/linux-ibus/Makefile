CXX ?= g++
CXXFLAGS ?= -std=c++17 -O2 -Wall -Wextra
CORE_DIR = ../windows-ime/src/core
INCLUDES = -I$(CORE_DIR)/include $(shell pkg-config --cflags ibus-1.0)
LIBS = $(shell pkg-config --libs ibus-1.0)
CORE_SRCS = $(wildcard $(CORE_DIR)/*.cpp)

ibus-engine-ovro: src/main.cpp $(CORE_SRCS)
	$(CXX) $(CXXFLAGS) $(INCLUDES) src/main.cpp $(CORE_SRCS) -o ibus-engine-ovro $(LIBS)

install: ibus-engine-ovro
	install -Dm755 ibus-engine-ovro /usr/libexec/ibus-engine-ovro
	install -Dm644 ovro.xml /usr/share/ibus/component/ovro.xml
	@echo "Installed! Run: ibus restart"

clean:
	rm -f ibus-engine-ovro
