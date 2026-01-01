// app/(tabs)/profile.tsx
import { arrayUnion, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { FC, useEffect, useState } from "react";
import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { auth, db } from "../../firebase";

const ProfileScreen: FC<any> = ({ route }) => {
  const [profile, setProfile] = useState<any>(null);
  const userId = auth.currentUser?.uid;
  const viewedUserId = route.params?.userId || userId;

  useEffect(() => {
    if (!viewedUserId) return;

    const fetchProfile = async () => {
      const docRef = doc(db, "profiles", viewedUserId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) setProfile(docSnap.data());
      else await setDoc(docRef, { followers: [] });
    };

    fetchProfile();
  }, [viewedUserId]);

  const followUser = async () => {
    if (!userId || userId === viewedUserId) return;

    try {
      const viewedProfileRef = doc(db, "profiles", viewedUserId);
      await updateDoc(viewedProfileRef, { followers: arrayUnion(userId) });
      Alert.alert("Followed successfully!");
      setProfile((prev: any) => ({
        ...prev,
        followers: [...(prev?.followers || []), userId],
      }));
    } catch (e: any) {
      Alert.alert("Follow failed", e.message);
    }
  };

  return (
    <ScrollView className="flex-1 bg-gray-900 p-4">
      <Text className="text-3xl font-bold text-white mb-6">Profile</Text>

      <View className="bg-gray-800/80 rounded-2xl p-6 mb-6">
        <Text className="text-white text-lg mb-2">User ID: {viewedUserId}</Text>
        <Text className="text-white text-lg mb-4">
          Followers: {(profile?.followers || []).length}
        </Text>

        {userId !== viewedUserId && (
          <TouchableOpacity
            onPress={followUser}
            className="bg-blue-600 py-3 px-6 rounded-full"
          >
            <Text className="text-white font-bold text-center">Follow</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
};

export default ProfileScreen;
